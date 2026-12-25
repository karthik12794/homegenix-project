import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useContext,
} from "react";
import { AppContext } from "./AppContextValue";

import { supabase } from "../lib/supabase";
import { bookings as initialBookings } from "../data/bookings";
import { notifications as initialNotifications } from "../data/notifications";


const STORAGE_KEYS = {
  user: "homegenix_user",
  workerProfile: "homegenix_worker_profile",
  mode: "homegenix_mode",
  bookings: "homegenix_bookings",
  notifications: "homegenix_notifications",
  favourites: "homegenix_favourites",
};

const PHOTO_BUCKET = "booking-photos";
const MAX_PHOTOS = 5;
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

// HOMEGENIX SUPPORT STORAGE
const SUPPORT_BUCKET = "support-attachments";
const SUPPORT_MAX_PHOTOS = 3;
const SUPPORT_MAX_PHOTO_SIZE = 50 * 1024;

const SUPPORT_ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];


const readStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved !== null ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.error(`Unable to read ${key}:`, error);
    return fallback;
  }
};

const saveStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Unable to save ${key}:`, error);
  }
};

const preparePhotos = (photos = []) => {
  if (!Array.isArray(photos)) return [];

  return photos.map((photo) => ({
    name: photo?.name || "Uploaded image",
    type: photo?.type || "",
    size: Number(photo?.size) || 0,
  }));
};

const getPhotoFile = (photo) => {
  if (photo instanceof File) return photo;
  if (photo?.file instanceof File) return photo.file;
  return null;
};

const createId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
    /[xy]/g,
    (character) => {
      const random = (Math.random() * 16) | 0;
      const value = character === "x" ? random : (random & 0x3) | 0x8;
      return value.toString(16);
    }
  );
};

const mapDatabaseWorkerProfile = (row) => {
  if (!row) return null;

  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: row.name || "",
    profession: row.profession || "",
    experience: row.experience ?? 0,
    description: row.description || "",
    location: row.location || "",
    phone: row.phone || "",
    photo: row.photo || "",
    qrImage: row.qr_image || "",
    available: row.available ?? true,

    // Customer rating information
    rating: Number(row.rating) || 0,
    totalReviews: Number(row.total_reviews) || 0,

    storageSource: "supabase",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const mapDatabaseBooking = (row, photoUrls = []) => {
  if (!row) return null;

  return {
    id: String(row.id),
    bookingCode: row.booking_code || "",
    displayId: row.booking_code || row.id,

    userId: row.customer_id ? String(row.customer_id) : null,

    // Authenticated user's UUID from auth.users.
    workerId: row.worker_id ? String(row.worker_id) : null,

    // Separate UUID from worker_profiles table.
    workerProfileId: row.worker_profile_id
      ? String(row.worker_profile_id)
      : null,

    service: row.service || "",
    problem: row.problem || "",
    location: row.location || "",

    amount: Number(row.amount) || 0,
    tip: Number(row.tip) || 0,

    date: row.preferred_date || "",
    time: row.preferred_time || "",

    status: row.status || "REQUESTED",
    paymentStatus: row.payment_status || "UNPAID",

    customerServiceStarted: Boolean(
      row.customer_service_started
    ),

    photos: preparePhotos(
      (row.photo_paths || []).map((path) => ({
        name: path.split("/").pop(),
        type: "",
        size: 0,
      }))
    ),

    photoPaths: row.photo_paths || [],
    photoUrls,

    customer: "Customer",

    worker: row.worker_id
      ? {
          id: String(row.worker_id),
          name: "Assigned Worker",
          profession: row.service || "",
        }
      : null,

    createdAt: row.created_at,
    updatedAt: row.updated_at,
    acceptedAt: row.accepted_at,
    arrivedAt: row.arrived_at,
    completedAt: row.completed_at,
    closedAt: row.closed_at,

    storageSource: "supabase",
  };
};

const mapDatabaseNotification = (row) => ({
  id: row.id,
  title: row.title || "HOMEGENIX Notification",
  message: row.message || "",
  role: row.role === "worker" ? "worker" : "user",
  bookingId: row.booking_id || null,
  read: Boolean(row.is_read),
  time: "Recently",
  createdAt: row.created_at,
  storageSource: "supabase",
});

const prepareAuthUser = (authUser) => {
  if (!authUser) return null;

  const savedWorkerData = readStorage(
    STORAGE_KEYS.workerProfile,
    null
  );

  const workerProfile =
    savedWorkerData?.ownerId === authUser.id
      ? savedWorkerData.profile
      : null;

  const metadata = authUser.user_metadata || {};

  return {
    id: authUser.id,
    email:
      metadata.profile_email ||
      authUser.email ||
      "",
    name:
      metadata.full_name ||
      metadata.name ||
      authUser.email?.split("@")[0] ||
      "HOMEGENIX User",
    phone:
      metadata.profile_phone ||
      authUser.phone ||
      "",
    dob: metadata.profile_dob || "",
    address: metadata.profile_address || "",
    photo: metadata.profile_photo || "",
    workerProfile,
  };
};

const prepareNotifications = (items) => {
  if (!Array.isArray(items)) return [];

  return items.map((item) => ({
    ...item,
    role: item.role === "worker" ? "worker" : "user",
  }));
};

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
const [adminLoading, setAdminLoading] = useState(false);

  const [mode, setMode] = useState(() =>
    readStorage(STORAGE_KEYS.mode, null)
  );

  const [bookings, setBookings] = useState(() =>
    readStorage(STORAGE_KEYS.bookings, initialBookings)
  );

  const [notifications, setNotifications] = useState(() =>
    prepareNotifications(
      readStorage(
        STORAGE_KEYS.notifications,
        initialNotifications
      )
    )
  );

  const [favourites, setFavourites] = useState(() =>
    readStorage(STORAGE_KEYS.favourites, [])
  );

  const bookingsRef = useRef(bookings);

  const setBookingsSafe = useCallback((action) => {
    const previous = bookingsRef.current;
    const next =
      typeof action === "function" ? action(previous) : action;

    if (!Array.isArray(next)) return;

    bookingsRef.current = next;
    setBookings(next);
  }, []);

  // ===================================================
  // SUPABASE AUTH SESSION
  // ===================================================

  useEffect(() => {
    let mounted = true;

    try {
      localStorage.removeItem("homegenix_registered_accounts");
    } catch (error) {
      console.error("Unable to remove old account storage:", error);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (session?.user) {
        setUser(prepareAuthUser(session.user));
      } else {
        setUser(null);
      }

      if (event === "SIGNED_OUT") {
        setMode(null);
        setBookingsSafe([]);
        setNotifications([]);
      }

      setAuthLoading(false);
    });

    const loadSession = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) throw error;
        if (!mounted) return;

        setUser(
          session?.user ? prepareAuthUser(session.user) : null
        );
      } catch (error) {
        console.error("Unable to restore Supabase session:", error);

        if (mounted) setUser(null);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    };

    loadSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [setBookingsSafe]);
    // ===================================================
// VERIFY ADMIN SESSION
// ===================================================

useEffect(() => {
  let cancelled = false;

  const verifyAdminSession = async () => {
    if (!user?.id) {
      setIsAdmin(false);
      return;
    }

    try {
      const { data, error } = await supabase.rpc(
        "homegenix_is_admin"
      );

      if (error) throw error;

      if (!cancelled) {
        setIsAdmin(data === true);
      }
    } catch (error) {
      console.error("Admin session verification failed:", error);

      if (!cancelled) {
        setIsAdmin(false);
      }
    }
  };

  verifyAdminSession();

  return () => {
    cancelled = true;
  };
}, [user?.id]);

  // ===================================================
  // LOAD WORKER PROFILE
  // ===================================================

  useEffect(() => {
    if (!user?.id) return;

    // Only skip the database request when the actual
    // Supabase worker profile is already loaded.
    if (user.workerProfile?.storageSource === "supabase") {
      return;
    }

    let cancelled = false;

    const loadWorkerProfile = async () => {
      try {
        const { data, error } = await supabase
          .from("worker_profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;
        if (!data || cancelled) return;

        const profile = mapDatabaseWorkerProfile(data);

        setUser((previousUser) => {
          if (
            !previousUser ||
            previousUser.id !== user.id ||
            previousUser.workerProfile?.storageSource === "supabase"
          ) {
            return previousUser;
          }

          return {
            ...previousUser,
            workerProfile: profile,
          };
        });
      } catch (error) {
        console.error("Unable to load worker profile:", error);
      }
    };

    loadWorkerProfile();

    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.workerProfile?.storageSource]);

  // ===================================================
  // BOOKING PHOTO SIGNED URLS
  // ===================================================

  const attachPhotoUrls = useCallback(async (rows) => {
    return Promise.all(
      (rows || []).map(async (row) => {
        const paths = Array.isArray(row.photo_paths)
          ? row.photo_paths
          : [];

        const photoUrls = await Promise.all(
          paths.map(async (path) => {
            const { data, error } = await supabase.storage
              .from(PHOTO_BUCKET)
              .createSignedUrl(path, 60 * 60);

            if (error) {
              console.error("Unable to create photo URL:", error);
              return null;
            }

            return data?.signedUrl || null;
          })
        );

        return mapDatabaseBooking(
          row,
          photoUrls.filter(Boolean)
        );
      })
    );
  }, []);

  // ===================================================
  // LOAD CUSTOMER RATINGS FOR BOOKINGS
  // ===================================================

  const attachCustomerRatings = useCallback(
    async (items) => {
      if (!user?.id || !items?.length) return items || [];

      try {
        const { data, error } = await supabase
          .from("booking_reviews")
          .select("booking_id, rating, review")
          .eq("customer_id", user.id);

        if (error) throw error;

        const ratingsMap = new Map(
          (data || []).map((item) => [
            item.booking_id,
            item,
          ])
        );

        return items.map((booking) => {
          const savedRating = ratingsMap.get(booking.id);

          return {
            ...booking,
            ratingSubmitted: Boolean(savedRating),
            customerRating: savedRating?.rating || null,
            customerReview: savedRating?.review || "",
          };
        });
      } catch (error) {
        console.error("Unable to load booking ratings:", error);
        return items;
      }
    },
    [user?.id]
  );

  // ===================================================
  // LOAD BOOKINGS FROM SUPABASE
  // ===================================================

  const refreshBookings = useCallback(async () => {
    if (!user?.id) return [];

    try {
      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const mappedBookings = await attachPhotoUrls(data || []);

      const bookingsWithRatings =
        await attachCustomerRatings(mappedBookings);

      setBookingsSafe(bookingsWithRatings);

      return bookingsWithRatings;
    } catch (error) {
      console.error("Unable to load bookings:", error);
      return [];
    }
  }, [
    user?.id,
    attachPhotoUrls,
    attachCustomerRatings,
    setBookingsSafe,
  ]);

  // ===================================================
  // LOAD NOTIFICATIONS FROM SUPABASE
  // ===================================================

  const refreshNotifications = useCallback(async () => {
    if (!user?.id) return [];

    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("recipient_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const mapped = (data || []).map(mapDatabaseNotification);

      setNotifications(mapped);

      return mapped;
    } catch (error) {
      console.error("Unable to load notifications:", error);
      return [];
    }
  }, [user?.id]);

  // ===================================================
  // HOMEGENIX SUPPORT: LOAD CONVERSATION MESSAGES
  // ===================================================

  const getSupportMessages = useCallback(
    async (ticketId) => {
      if (!user?.id || !ticketId) {
        return {
          success: false,
          messages: [],
          message: "Please log in again.",
        };
      }

      try {
        const { data, error } = await supabase
          .from("support_messages")
          .select("*")
          .eq("ticket_id", ticketId)
          .order("created_at", { ascending: true });

        if (error) throw error;

        const messages = await Promise.all(
          (data || []).map(async (item) => {
            const attachments = await Promise.all(
              (Array.isArray(item.attachments)
                ? item.attachments
                : []
              ).map(async (attachment) => {
                const { data: urlData, error: urlError } =
                  await supabase.storage
                    .from(SUPPORT_BUCKET)
                    .createSignedUrl(attachment.path, 60 * 60);

                if (urlError) {
                  console.error(
                    "Support attachment URL failed:",
                    urlError
                  );
                }

                return {
                  ...attachment,
                  url: urlData?.signedUrl || null,
                };
              })
            );

            return {
              ...item,
              attachments,
            };
          })
        );

        return {
          success: true,
          messages,
        };
      } catch (error) {
        console.error("Support messages loading failed:", error);

        return {
          success: false,
          messages: [],
          message:
            error?.message || "Unable to load support messages.",
        };
      }
    },
    [user?.id]
  );

  // ===================================================
  // HOMEGENIX SUPPORT: LOAD TICKETS
  // ===================================================

  const refreshSupportTickets = useCallback(async () => {
    if (!user?.id) return [];

    try {
      const { data, error } = await supabase
        .from("support_tickets")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const tickets = await Promise.all(
        (data || []).map(async (ticket) => {
          const result = await getSupportMessages(ticket.id);

          return {
            ...ticket,
            messages: result.success ? result.messages : [],
          };
        })
      );

      return tickets;
    } catch (error) {
      console.error("Support tickets loading failed:", error);
      return [];
    }
  }, [user?.id, getSupportMessages]);

  // ===================================================
  // HOMEGENIX SUPPORT: SEND MESSAGE WITH PHOTOS
  // ===================================================

  const sendSupportMessage = useCallback(
    async (ticketId, message, photos = [], role = "user") => {
      const uploadedPaths = [];

      try {
        if (!user?.id || !ticketId) {
          throw new Error("Please log in again.");
        }

        const messageText = String(message || "").trim();

        if (!messageText) {
          throw new Error("Please enter your message.");
        }

        const selectedPhotos = Array.isArray(photos)
          ? photos
          : [];

        if (selectedPhotos.length > SUPPORT_MAX_PHOTOS) {
          throw new Error("You can upload a maximum of 3 photos.");
        }

        const files = selectedPhotos.map(getPhotoFile);

        if (files.some((file) => !file)) {
          throw new Error(
            "One or more photos are unavailable. Please select them again."
          );
        }

        for (const file of files) {
          if (!SUPPORT_ALLOWED_TYPES.includes(file.type)) {
            throw new Error(
              "Only JPEG, PNG and WebP photos are allowed."
            );
          }

          if (file.size > SUPPORT_MAX_PHOTO_SIZE) {
            throw new Error(
              "Each support photo must be 50 KB or smaller."
            );
          }
        }

        const { data: ticket, error: ticketError } =
          await supabase
            .from("support_tickets")
            .select("id, owner_id, owner_role")
            .eq("id", ticketId)
            .single();

        if (ticketError) throw ticketError;

        const senderRole = isAdmin ? "admin" : role;

        if (
          !isAdmin &&
          (
            !["user", "worker"].includes(senderRole) ||
            ticket.owner_id !== user.id ||
            ticket.owner_role !== senderRole
          )
        ) {
          throw new Error(
            "You do not have permission to reply to this ticket."
          );
        }

        const messageId = createId();

        const attachments = [];

        for (let index = 0; index < files.length; index += 1) {
          const file = files[index];

          const safeName = file.name
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .slice(-80);

          const fileName = `${index + 1}-${safeName || "photo"}`;

          const path = `${ticket.owner_id}/${ticketId}/${messageId}/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from(SUPPORT_BUCKET)
            .upload(path, file, {
              cacheControl: "3600",
              upsert: false,
              contentType: file.type,
            });

          if (uploadError) throw uploadError;

          uploadedPaths.push(path);

          attachments.push({
            path,
            name: file.name,
            type: file.type,
            size: file.size,
          });
        }

        const { data, error } = await supabase
          .from("support_messages")
          .insert({
            id: messageId,
            ticket_id: ticketId,
            sender_id: user.id,
            sender_role: senderRole,
            message: messageText,
            attachments,
          })
          .select()
          .single();

        if (error) throw error;

        if (isAdmin) {
          await supabase
            .from("support_tickets")
            .update({
              status: "in_progress",
              updated_at: new Date().toISOString(),
            })
            .eq("id", ticketId);
        }

        return {
          success: true,
          message: "Support message sent successfully.",
          data,
        };
      } catch (error) {
        console.error("Support message sending failed:", error);

        if (uploadedPaths.length > 0) {
          const { error: cleanupError } = await supabase.storage
            .from(SUPPORT_BUCKET)
            .remove(uploadedPaths);

          if (cleanupError) {
            console.error(
              "Support photo cleanup failed:",
              cleanupError
            );
          }
        }

        return {
          success: false,
          message:
            error?.message || "Unable to send your support message.",
        };
      }
    },
    [user?.id, isAdmin]
  );

  // ===================================================
  // HOMEGENIX SUPPORT: CREATE TICKET
  // ===================================================

  const createSupportTicket = useCallback(
    async (subject, message, photos = [], role = "user") => {
      try {
        if (!user?.id || isAdmin) {
          throw new Error(
            "Please log in with a customer or worker account."
          );
        }

        if (!["user", "worker"].includes(role)) {
          throw new Error("Invalid support account type.");
        }

        const ticketSubject = String(subject || "").trim();
        const messageText = String(message || "").trim();

        if (!ticketSubject || !messageText) {
          throw new Error("Please enter a subject and message.");
        }

        const { data: ticket, error } = await supabase
          .from("support_tickets")
          .insert({
            owner_id: user.id,
            owner_role: role,
            subject: ticketSubject,
            status: "open",
          })
          .select()
          .single();

        if (error) throw error;

        const result = await sendSupportMessage(
          ticket.id,
          messageText,
          photos,
          role
        );

        if (!result.success) {
          throw new Error(result.message);
        }

        return {
          success: true,
          message: "Your support query has been submitted.",
          ticket,
        };
      } catch (error) {
        console.error("Support ticket creation failed:", error);

        return {
          success: false,
          message:
            error?.message || "Unable to submit your support query.",
        };
      }
    },
    [user?.id, isAdmin, sendSupportMessage]
  );

  // ===================================================
  // HOMEGENIX SUPPORT: UPDATE TICKET STATUS (ADMIN)
  // ===================================================

  const updateSupportTicketStatus = useCallback(
    async (ticketId, status) => {
      const allowedStatuses = [
        "open",
        "in_progress",
        "resolved",
        "closed",
      ];

      if (!user?.id || !isAdmin) {
        return {
          success: false,
          message: "Admin access required.",
        };
      }

      if (!allowedStatuses.includes(status)) {
        return {
          success: false,
          message: "Invalid support ticket status.",
        };
      }

      try {
        const { error } = await supabase
          .from("support_tickets")
          .update({
            status,
            updated_at: new Date().toISOString(),
          })
          .eq("id", ticketId);

        if (error) throw error;

        return {
          success: true,
          message: "Support ticket status updated.",
        };
      } catch (error) {
        console.error("Support status update failed:", error);

        return {
          success: false,
          message:
            error?.message || "Unable to update ticket status.",
        };
      }
    },
    [user?.id, isAdmin]
  );

  // ===================================================
  // LOAD ACCOUNT DATA AFTER LOGIN
  // ===================================================

  useEffect(() => {
    if (!user?.id) return;

    let cancelled = false;

    const loadAccountData = async () => {
      const [bookingResult, notificationResult] = await Promise.all([
        supabase
          .from("bookings")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("notifications")
          .select("*")
          .eq("recipient_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      if (cancelled) return;

      if (bookingResult.error) {
        console.error("Booking loading failed:", bookingResult.error);
      } else {
        const mapped = await attachPhotoUrls(
          bookingResult.data || []
        );

        const bookingsWithRatings =
          await attachCustomerRatings(mapped);

        if (!cancelled) {
          setBookingsSafe(bookingsWithRatings);
        }
      }

      if (notificationResult.error) {
        console.error(
          "Notification loading failed:",
          notificationResult.error
        );
      } else if (!cancelled) {
        setNotifications(
          (notificationResult.data || []).map(
            mapDatabaseNotification
          )
        );
      }
    };

    loadAccountData();

    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    attachPhotoUrls,
    attachCustomerRatings,
    setBookingsSafe,
  ]);

  // ===================================================
  // SUPABASE REALTIME
  // ===================================================

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`homegenix-account-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
        },
        () => {
          refreshBookings();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${user.id}`,
        },
        () => {
          refreshNotifications();
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          console.error("HOMEGENIX Realtime connection failed.");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, refreshBookings, refreshNotifications]);

  // ===================================================
  // ACCOUNT REGISTRATION
  // ===================================================

  const registerAccount = useCallback(async (accountData) => {
    if (!accountData) {
      return {
        success: false,
        message: "Please enter your account details.",
      };
    }

    const email = String(accountData.email || "")
      .trim()
      .toLowerCase();

    const password = String(accountData.password || "");
    const name = String(accountData.name || "").trim();

    if (!email || !password || !name) {
      return {
        success: false,
        message: "Email, full name and password are required.",
      };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
        },
      });

      if (error) throw error;

      if (data.user && data.session) {
        const loggedInUser = prepareAuthUser(data.user);

        setUser(loggedInUser);
        setMode(null);

        return {
          success: true,
          message: "Account created successfully.",
          user: loggedInUser,
          requiresEmailConfirmation: false,
        };
      }

      return {
        success: true,
        message:
          "Account created. Please check your email to confirm your account before logging in.",
        user: null,
        requiresEmailConfirmation: true,
      };
    } catch (error) {
      console.error("Supabase registration failed:", error);

      let message =
        error?.message ||
        "Unable to create your account. Please try again.";

      if (
        message.toLowerCase().includes("already registered") ||
        message.toLowerCase().includes("already exists")
      ) {
        message = "This email address is already registered.";
      }

      return { success: false, message };
    }
  }, []);

  // ===================================================
  // LOGIN
  // ===================================================

  const loginAccount = useCallback(async (email, password) => {
    const normalizedEmail = String(email || "")
      .trim()
      .toLowerCase();

    const enteredPassword = String(password || "");

    if (!normalizedEmail || !enteredPassword) {
      return {
        success: false,
        message: "Please enter your email and password.",
      };
    }

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password: enteredPassword,
        });

      if (error) throw error;

      const loggedInUser = prepareAuthUser(data.user);

      setUser(loggedInUser);
      setMode(null);

      return {
        success: true,
        message: "Login successful.",
        user: loggedInUser,
      };
    } catch (error) {
      console.error("Supabase login failed:", error);

      return {
        success: false,
        message:
          error?.message === "Invalid login credentials"
            ? "Invalid email or password. Please check your details."
            : error?.message || "Unable to log in. Please try again.",
      };
    }
  }, []);
  // ===================================================
// ADMIN LOGIN
// ===================================================

const loginAdmin = useCallback(
  async (adminName, username, password) => {
    const adminEmail = String(
      import.meta.env.VITE_HOMEGENIX_ADMIN_EMAIL || ""
    )
      .trim()
      .toLowerCase();

    const enteredName = String(adminName || "").trim();
    const enteredUsername = String(username || "").trim();
    const enteredPassword = String(password || "");

    if (
      !adminEmail ||
      !enteredName ||
      !enteredUsername ||
      !enteredPassword
    ) {
      return {
        success: false,
        message: "Please fill in all admin login details.",
      };
    }

    setAdminLoading(true);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: adminEmail,
          password: enteredPassword,
        });

      if (error) throw error;

      const { data: verified, error: verifyError } =
        await supabase.rpc(
          "homegenix_verify_admin_identity",
          {
            p_admin_name: enteredName,
            p_username: enteredUsername,
          }
        );

      if (verifyError) throw verifyError;

      if (verified !== true) {
        await supabase.auth.signOut();
        setUser(null);
        setIsAdmin(false);

        return {
          success: false,
          message: "Admin details are incorrect or access is inactive.",
        };
      }

      const loggedInUser = prepareAuthUser(data.user);

      setUser(loggedInUser);
      setIsAdmin(true);
      setMode(null);

      return {
        success: true,
        message: "Admin login successful.",
        user: loggedInUser,
      };
    } catch (error) {
      console.error("Admin login failed:", error);

      await supabase.auth.signOut();
      setUser(null);
      setIsAdmin(false);

      return {
        success: false,
        message:
          error?.message === "Invalid login credentials"
            ? "Invalid admin password."
            : error?.message || "Unable to log in as admin.",
      };
    } finally {
      setAdminLoading(false);
    }
  },
  []
);

  // ===================================================
  // FORGOT PASSWORD
  // ===================================================

  const resetPassword = useCallback(async (email) => {
    const normalizedEmail = String(email || "")
      .trim()
      .toLowerCase();

    if (!normalizedEmail) {
      return {
        success: false,
        message: "Please enter your registered email address.",
      };
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        normalizedEmail,
        { redirectTo: window.location.origin }
      );

      if (error) throw error;

      return {
        success: true,
        message:
          "If an account exists for this email, a password recovery link will be sent.",
      };
    } catch (error) {
      console.error("Password recovery request failed:", error);

      return {
        success: false,
        message:
          error?.message ||
          "Unable to send the recovery email. Please try again.",
      };
    }
  }, []);

  // ===================================================
  // UPDATE PASSWORD
  // ===================================================

  const updatePassword = useCallback(async (newPassword) => {
    const password = String(newPassword || "");

    if (!password) {
      return {
        success: false,
        message: "Please enter your new password.",
      };
    }

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      return {
        success: true,
        message: "Your password has been updated successfully.",
      };
    } catch (error) {
      console.error("Password update failed:", error);

      return {
        success: false,
        message:
          error?.message ||
          "Unable to update your password. Please try again.",
      };
    }
  }, []);

  // ===================================================
  // SAVE CUSTOMER PROFILE
  // ===================================================

  const saveUserProfile = useCallback(
    async (profile) => {
      if (!user?.id) {
        return {
          success: false,
          message: "Please log in again to save your profile.",
        };
      }

      if (!profile) {
        return {
          success: false,
          message: "Invalid profile information.",
        };
      }

      try {
        const {
          data: { user: authUser },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authUser || authUser.id !== user.id) {
          throw new Error(
            "Your login session has changed. Please log in again."
          );
        }

        const metadata = authUser.user_metadata || {};

        const updatedMetadata = {
          ...metadata,
          full_name: String(profile.name || "").trim(),
          profile_phone: String(profile.phone || "").trim(),
          profile_email: String(profile.email || "").trim(),
          profile_dob: profile.dob || "",
          profile_address: String(profile.address || "").trim(),
        };

        if (profile.photo !== undefined) {
          updatedMetadata.profile_photo = profile.photo || "";
        }

        const { data, error } = await supabase.auth.updateUser({
          data: updatedMetadata,
        });

        if (error) throw error;

        const updatedUser = prepareAuthUser(data.user);

        setUser((previousUser) => {
          if (!previousUser || previousUser.id !== user.id) {
            return previousUser;
          }

          return {
            ...previousUser,
            ...updatedUser,
            workerProfile: previousUser.workerProfile,
          };
        });

        return {
          success: true,
          message: "Your profile has been saved successfully.",
          user: updatedUser,
        };
      } catch (error) {
        console.error("Customer profile save failed:", error);

        return {
          success: false,
          message:
            error?.message ||
            "Unable to save your profile. Please try again.",
        };
      }
    },
    [user]
  );

  // ===================================================
  // SAVE USER AND WORKER PROFILE LOCALLY
  // ===================================================

  useEffect(() => {
    if (user) {
      saveStorage(STORAGE_KEYS.user, user);

      if (user.workerProfile) {
        saveStorage(STORAGE_KEYS.workerProfile, {
          ownerId: user.id,
          profile: user.workerProfile,
        });
      }
    } else {
      try {
        localStorage.removeItem(STORAGE_KEYS.user);
      } catch (error) {
        console.error("Unable to clear saved user:", error);
      }
    }
  }, [user]);

  useEffect(() => {
    saveStorage(STORAGE_KEYS.mode, mode);
  }, [mode]);

  useEffect(() => {
    saveStorage(STORAGE_KEYS.bookings, bookings);
  }, [bookings]);

  useEffect(() => {
    saveStorage(STORAGE_KEYS.notifications, notifications);
  }, [notifications]);

  useEffect(() => {
    saveStorage(STORAGE_KEYS.favourites, favourites);
  }, [favourites]);

  // ===================================================
  // SAVE WORKER PROFILE
  // ===================================================

  const saveWorkerProfile = useCallback(
    async (profile) => {
      if (!profile) {
        return {
          success: false,
          message: "Invalid worker profile.",
        };
      }

      if (!user?.id) {
        return {
          success: false,
          message: "Please log in again to save your profile.",
        };
      }

      try {
        const currentProfile = user.workerProfile || {};

        const isSupabaseProfile =
          profile.storageSource === "supabase" ||
          currentProfile.storageSource === "supabase";

        const isExistingLocalProfile =
          !isSupabaseProfile &&
          Boolean(currentProfile.profession || currentProfile.name);

        if (isExistingLocalProfile) {
          const localProfile = {
            ...currentProfile,
            ...profile,
            storageSource: "local",
          };

          setUser((previousUser) => {
            if (!previousUser || previousUser.id !== user.id) {
              return previousUser;
            }

            return {
              ...previousUser,
              workerProfile: localProfile,
            };
          });

          return {
            success: true,
            profile: localProfile,
            storage: "local",
          };
        }

        const databaseProfile = {
          user_id: user.id,
          name: profile.name,
          profession: profile.profession,
          experience: Number(profile.experience) || 0,
          description: profile.description || "",
          location: profile.location,
          phone: profile.phone || "",
          photo: profile.photo || null,
          qr_image: profile.qrImage || null,
          available: profile.available ?? true,
          updated_at: new Date().toISOString(),
        };

        const { data, error } = await supabase
          .from("worker_profiles")
          .upsert(databaseProfile, { onConflict: "user_id" })
          .select()
          .single();

        if (error) throw error;

        const savedProfile = {
          ...mapDatabaseWorkerProfile(data),
          completedJobs: profile.completedJobs || 0,
          rating: profile.rating || "",
        };

        setUser((previousUser) => {
          if (!previousUser || previousUser.id !== user.id) {
            return previousUser;
          }

          return {
            ...previousUser,
            workerProfile: savedProfile,
          };
        });

        return {
          success: true,
          profile: savedProfile,
          storage: "supabase",
        };
      } catch (error) {
        console.error("Worker profile save failed:", error);

        return {
          success: false,
          message:
            error?.message ||
            "Unable to save your worker profile. Please try again.",
        };
      }
    },
    [user]
  );

  const getWorkerProfile = useCallback(
    () => user?.workerProfile || null,
    [user]
  );

  // ===================================================
  // ROLE-SPECIFIC NOTIFICATIONS
  // ===================================================

  const getNotifications = useCallback(
    (role) => {
      const selectedRole = role === "worker" ? "worker" : "user";

      return notifications.filter(
        (item) => item.role === selectedRole
      );
    },
    [notifications]
  );

  const addNotification = useCallback(
    (title, message, role) => {
      const selectedRole =
        role === "worker" || role === "user"
          ? role
          : mode === "worker"
            ? "worker"
            : "user";

      const newNotification = {
        id: `${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        title,
        message,
        role: selectedRole,
        time: "Just now",
        read: false,
        createdAt: new Date().toISOString(),
      };

      setNotifications((previous) => [
        newNotification,
        ...previous,
      ]);

      return newNotification;
    },
    [mode]
  );

  const markNotificationRead = useCallback(
    async (id, role) => {
      const notification = notifications.find(
        (item) => String(item.id) === String(id)
      );

      if (!notification) return;

      setNotifications((previous) =>
        previous.map((item) =>
          String(item.id) === String(id)
            ? { ...item, read: true }
            : item
        )
      );

      if (notification.storageSource === "supabase") {
        const { error } = await supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("id", id)
          .eq("recipient_id", user?.id);

        if (error) {
          console.error("Unable to mark notification as read:", error);
          refreshNotifications();
        }
      }
    },
    [notifications, user?.id, refreshNotifications]
  );

  const markAllNotificationsRead = useCallback(
    async (role) => {
      const selectedRole =
        role === "worker" || role === "user" ? role : null;

      setNotifications((previous) =>
        previous.map((item) =>
          !selectedRole || item.role === selectedRole
            ? { ...item, read: true }
            : item
        )
      );

      if (!user?.id) return;

      let query = supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("recipient_id", user.id)
        .eq("is_read", false);

      if (selectedRole) {
        query = query.eq("role", selectedRole);
      }

      const { error } = await query;

      if (error) {
        console.error("Unable to mark notifications as read:", error);
        refreshNotifications();
      }
    },
    [user?.id, refreshNotifications]
  );

  const userNotifications = notifications.filter(
    (item) => item.role === "user"
  );

  const workerNotifications = notifications.filter(
    (item) => item.role === "worker"
  );

  const userUnreadCount = userNotifications.filter(
    (item) => !item.read
  ).length;

  const workerUnreadCount = workerNotifications.filter(
    (item) => !item.read
  ).length;

  // ===================================================
  // DIRECT BOOKING - SUPABASE + STORAGE
  // ===================================================

  const createDirectBooking = useCallback(
    async (bookingData) => {
      const uploadedPaths = [];

      try {
        if (!user?.id) {
          throw new Error("Please log in before booking a worker.");
        }

        if (!bookingData?.service) {
          throw new Error("Please select a service.");
        }

        if (!bookingData.workerId || !bookingData.workerProfileId) {
          throw new Error("Please select a registered worker.");
        }

        if (String(bookingData.workerId) === String(user.id)) {
          throw new Error("You cannot book your own worker profile.");
        }

        const amount = Number(bookingData.amount);
        const tip = Number(bookingData.tip);

        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Please enter a valid booking amount.");
        }

        if (!Number.isFinite(tip) || tip < 0) {
          throw new Error("Please enter a valid tip amount.");
        }

        const selectedPhotos = Array.isArray(bookingData.photos)
          ? bookingData.photos
          : [];

        if (
          selectedPhotos.length < 1 ||
          selectedPhotos.length > MAX_PHOTOS
        ) {
          throw new Error("Please upload between 1 and 5 photos.");
        }

        const files = selectedPhotos.map(getPhotoFile);

        if (files.some((file) => !file)) {
          throw new Error(
            "One or more photos are not available. Please select them again."
          );
        }

        for (const file of files) {
          if (!file.type?.startsWith("image/")) {
            throw new Error("Only image files are allowed.");
          }

          if (file.size > MAX_PHOTO_SIZE) {
            throw new Error("Each photo must be 5 MB or smaller.");
          }
        }

        const { data: workerProfile, error: workerError } =
          await supabase
            .from("worker_profiles")
            .select("id, user_id, name, profession, available")
            .eq("id", bookingData.workerProfileId)
            .eq("user_id", bookingData.workerId)
            .maybeSingle();

        if (workerError) throw workerError;

        if (!workerProfile) {
          throw new Error("This worker profile could not be found.");
        }

        if (!workerProfile.available) {
          throw new Error(
            "This worker is currently unavailable. Please select another worker."
          );
        }

        const bookingId = createId();

        const bookingCode = `HG${Date.now()}${Math.floor(
          1000 + Math.random() * 9000
        )}`;

        for (let index = 0; index < files.length; index += 1) {
          const file = files[index];

          const safeName = file.name
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .slice(-80);

          const fileName = `${index + 1}-${createId()}-${
            safeName || "photo"
          }`;

          const path = `${user.id}/${bookingId}/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from(PHOTO_BUCKET)
            .upload(path, file, {
              cacheControl: "3600",
              upsert: false,
              contentType: file.type,
            });

          if (uploadError) throw uploadError;

          uploadedPaths.push(path);
        }

        const insertData = {
          id: bookingId,
          booking_code: bookingCode,
          customer_id: user.id,
          worker_id: workerProfile.user_id,
          worker_profile_id: workerProfile.id,
          service: String(bookingData.service),
          problem: String(bookingData.problem || ""),
          location: String(bookingData.location || ""),
          amount,
          tip,
          preferred_date: bookingData.date || null,
          preferred_time: bookingData.time || "",
          photo_paths: uploadedPaths,
          status: "REQUESTED",
          payment_status: "UNPAID",
        };

        const { data, error } = await supabase
          .from("bookings")
          .insert(insertData)
          .select()
          .single();

        if (error) throw error;

        const [mappedBooking] = await attachPhotoUrls([data]);

        setBookingsSafe((previous) => [
          mappedBooking,
          ...previous.filter((item) => item.id !== mappedBooking.id),
        ]);

        await refreshNotifications();

        return {
          success: true,
          message: "Booking request sent successfully.",
          booking: mappedBooking,
        };
      } catch (error) {
        console.error("Direct booking failed:", error);

        if (uploadedPaths.length > 0) {
          const { error: cleanupError } = await supabase.storage
            .from(PHOTO_BUCKET)
            .remove(uploadedPaths);

          if (cleanupError) {
            console.error(
              "Unable to clean up uploaded booking photos:",
              cleanupError
            );
          }
        }

        return {
          success: false,
          message:
            error?.message ||
            "Unable to send your booking request. Please try again.",
        };
      }
    },
    [
      user,
      attachPhotoUrls,
      setBookingsSafe,
      refreshNotifications,
    ]
  );

  // ===================================================
  // LEGACY LOCAL BOOKING - RETAINED FOR EXISTING DEMO UI
  // ===================================================

  const addBooking = useCallback(
    (booking) => {
      if (!booking || !booking.service) {
        throw new Error("Invalid booking information.");
      }

      const amount = Number(booking.amount);
      const tip = Number(booking.tip);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Please enter a valid booking amount.");
      }

      if (!Number.isFinite(tip) || tip < 0) {
        throw new Error("Please enter a valid tip amount.");
      }

      const now = new Date().toISOString();

      const newBooking = {
        ...booking,
        id: `HG${Date.now()}${Math.floor(Math.random() * 10000)}`,
        userId: user?.id || null,
        customer: user?.name || "Customer",
        worker: null,
        workerId: null,
        status: "REQUESTED",
        amount,
        tip,
        photos: preparePhotos(booking.photos),
        paymentStatus: "UNPAID",
        createdAt: now,
        updatedAt: now,
        acceptedAt: null,
        arrivedAt: null,
        completedAt: null,
        closedAt: null,
        lastRejectedBy: null,
        acceptanceAttempts: 0,
      };

      setBookingsSafe((previous) => [
        newBooking,
        ...previous,
      ]);

      return newBooking;
    },
    [user, setBookingsSafe]
  );

  const updateBooking = useCallback(
    (id, updates) => {
      if (!id || !updates) return false;

      const existing = bookingsRef.current.some(
        (booking) => booking.id === id
      );

      if (!existing) return false;

      const now = new Date().toISOString();

      setBookingsSafe((previous) =>
        previous.map((booking) =>
          booking.id === id
            ? {
                ...booking,
                ...updates,
                updatedAt: now,
              }
            : booking
        )
      );

      return true;
    },
    [setBookingsSafe]
  );

  // ===================================================
  // LOCAL CACHE UPDATE AFTER SECURE RPC ACCEPTANCE
  // ===================================================

  const acceptBooking = useCallback(
    (id, worker) => {
      if (!id || !worker?.id) return false;

      const currentBooking = bookingsRef.current.find(
        (booking) => booking.id === id
      );

      if (!currentBooking) return false;

      if (
        currentBooking.status !== "REQUESTED" ||
        (currentBooking.workerId &&
          String(currentBooking.workerId) !== String(worker.id))
      ) {
        return false;
      }

      const now = new Date().toISOString();

      setBookingsSafe((previous) =>
        previous.map((booking) =>
          booking.id === id
            ? {
                ...booking,
                status: "ACCEPTED",
                worker: {
                  id: worker.id,
                  name: worker.name || "Worker",
                  profession: worker.profession || "",
                },
                workerId: worker.id,
                acceptedAt: now,
                updatedAt: now,
                lastRejectedBy: null,
              }
            : booking
        )
      );

      return true;
    },
    [setBookingsSafe]
  );

  // ===================================================
  // WORKER ACCEPTS BOOKING
  // ===================================================

  const acceptWorkerBooking = useCallback(
    async (bookingId) => {
      if (!user?.id || !bookingId) {
        return {
          success: false,
          message: "Please log in again or select a valid booking.",
        };
      }

      try {
        const { error } = await supabase.rpc(
          "homegenix_accept_booking",
          { p_booking_id: bookingId }
        );

        if (error) throw error;

        await Promise.all([
          refreshBookings(),
          refreshNotifications(),
        ]);

        return {
          success: true,
          message: "Booking accepted successfully.",
        };
      } catch (error) {
        console.error("Booking acceptance failed:", error);

        return {
          success: false,
          message: error?.message || "Unable to accept this booking.",
        };
      }
    },
    [user?.id, refreshBookings, refreshNotifications]
  );

  // ===================================================
  // WORKER REJECTS BOOKING
  // ===================================================

  const rejectWorkerBooking = useCallback(
    async (bookingId) => {
      if (!user?.id || !bookingId) {
        return {
          success: false,
          message: "Please log in again or select a valid booking.",
        };
      }

      try {
        const { error } = await supabase.rpc(
          "homegenix_reject_booking",
          { p_booking_id: bookingId }
        );

        if (error) throw error;

        await Promise.all([
          refreshBookings(),
          refreshNotifications(),
        ]);

        return {
          success: true,
          message: "Booking rejected successfully.",
        };
      } catch (error) {
        console.error("Booking rejection failed:", error);

        return {
          success: false,
          message: error?.message || "Unable to reject this booking.",
        };
      }
    },
    [user?.id, refreshBookings, refreshNotifications]
  );

  // ===================================================
  // WORKER MARKS ARRIVAL
  // ===================================================

  const markWorkerArrived = useCallback(
    async (bookingId) => {
      if (!user?.id || !bookingId) {
        return {
          success: false,
          message: "Please log in again or select a valid booking.",
        };
      }

      try {
        const { error } = await supabase.rpc(
          "homegenix_mark_worker_arrived",
          { p_booking_id: bookingId }
        );

        if (error) throw error;

        await Promise.all([
          refreshBookings(),
          refreshNotifications(),
        ]);

        return {
          success: true,
          message: "Arrival marked. Waiting for customer confirmation.",
        };
      } catch (error) {
        console.error("Worker arrival failed:", error);

        return {
          success: false,
          message: error?.message || "Unable to mark arrival.",
        };
      }
    },
    [user?.id, refreshBookings, refreshNotifications]
  );

  // ===================================================
  // CUSTOMER CONFIRMS WORKER ARRIVAL
  // ===================================================

  const confirmWorkerArrival = useCallback(
    async (bookingId) => {
      if (!user?.id) {
        return {
          success: false,
          message: "Please log in again.",
        };
      }

      if (!bookingId) {
        return {
          success: false,
          message: "Invalid booking.",
        };
      }

      try {
        const { error } = await supabase.rpc(
          "homegenix_confirm_worker_arrival",
          {
            p_booking_id: bookingId,
          }
        );

        if (error) throw error;

        await refreshBookings();

        return {
          success: true,
          message: "Worker arrival confirmed successfully.",
        };
      } catch (error) {
        console.error("Worker arrival confirmation failed:", error);

        return {
          success: false,
          message:
            error?.message ||
            "Unable to confirm worker arrival. Please try again.",
        };
      }
    },
    [user?.id, refreshBookings]
  );

  // ===================================================
  // CUSTOMER VERIFIES WORKER BOOKING CODE
  // ===================================================

  const verifyBookingCode = useCallback(
    async (bookingId, code) => {
      if (!user?.id) {
        return {
          success: false,
          message: "Please log in again.",
        };
      }

      if (!bookingId || !String(code || "").trim()) {
        return {
          success: false,
          message: "Please enter the verification code.",
        };
      }

      try {
        const { error } = await supabase.rpc(
          "homegenix_verify_booking_code",
          {
            p_booking_id: bookingId,
            p_booking_code: String(code).trim(),
          }
        );

        if (error) throw error;

        await refreshBookings();
        await refreshNotifications();

        return {
          success: true,
          message: "Worker verified successfully.",
        };
      } catch (error) {
        console.error("Booking code verification failed:", error);

        return {
          success: false,
          message:
            error?.message ||
            "Incorrect verification code. Please try again.",
        };
      }
    },
    [user?.id, refreshBookings, refreshNotifications]
  );

  // ===================================================
  // CUSTOMER CONFIRMS SERVICE STARTED
  // ===================================================

  const confirmCustomerServiceStarted = useCallback(
    async (bookingId) => {
      if (!user?.id) {
        return {
          success: false,
          message: "Please log in again.",
        };
      }

      if (!bookingId) {
        return {
          success: false,
          message: "Invalid booking.",
        };
      }

      try {
        const { error } = await supabase.rpc(
          "homegenix_customer_service_started",
          {
            p_booking_id: bookingId,
          }
        );

        if (error) throw error;

        await Promise.all([
          refreshBookings(),
          refreshNotifications(),
        ]);

        return {
          success: true,
          message: "Service-start confirmation sent successfully.",
        };
      } catch (error) {
        console.error(
          "Customer service-start confirmation failed:",
          error
        );

        return {
          success: false,
          message:
            error?.message ||
            "Unable to confirm service started. Please try again.",
        };
      }
    },
    [user?.id, refreshBookings, refreshNotifications]
  );

  // ===================================================
  // WORKER REQUESTS CUSTOMER AUTHORIZATION
  // ===================================================

  const requestWorkAuthorization = useCallback(
    async (bookingId) => {
      if (!user?.id || !bookingId) {
        return {
          success: false,
          message: "Please log in again or select a valid booking.",
        };
      }

      try {
        const { error } = await supabase.rpc(
          "homegenix_request_work_authorization",
          { p_booking_id: bookingId }
        );

        if (error) throw error;

        await Promise.all([
          refreshBookings(),
          refreshNotifications(),
        ]);

        return {
          success: true,
          message: "Authorization request sent to the customer.",
        };
      } catch (error) {
        console.error("Authorization request failed:", error);

        return {
          success: false,
          message:
            error?.message ||
            "Unable to request authorization. Please try again.",
        };
      }
    },
    [user?.id, refreshBookings, refreshNotifications]
  );

  // ===================================================
  // WORKER STARTS VERIFIED SERVICE
  // ===================================================

  const startService = useCallback(
    async (bookingId) => {
      if (!user?.id || !bookingId) {
        return {
          success: false,
          message: "Please log in again or select a valid booking.",
        };
      }

      try {
        const { error } = await supabase.rpc(
          "homegenix_start_service",
          { p_booking_id: bookingId }
        );

        if (error) throw error;

        await Promise.all([
          refreshBookings(),
          refreshNotifications(),
        ]);

        return {
          success: true,
          message: "Service started successfully.",
        };
      } catch (error) {
        console.error("Starting service failed:", error);

        return {
          success: false,
          message:
            error?.message ||
            "Unable to start the service. Please try again.",
        };
      }
    },
    [user?.id, refreshBookings, refreshNotifications]
  );

  // ===================================================
  // WORKER MARKS SERVICE COMPLETED
  // ===================================================

  const completeService = useCallback(
    async (bookingId) => {
      if (!user?.id || !bookingId) {
        return {
          success: false,
          message: "Please log in again or select a valid booking.",
        };
      }

      try {
        const { error } = await supabase.rpc(
          "homegenix_complete_service",
          { p_booking_id: bookingId }
        );

        if (error) throw error;

        await Promise.all([
          refreshBookings(),
          refreshNotifications(),
        ]);

        return {
          success: true,
          message: "Service marked as completed successfully.",
        };
      } catch (error) {
        console.error("Completing service failed:", error);

        return {
          success: false,
          message:
            error?.message ||
            "Unable to complete the service. Please try again.",
        };
      }
    },
    [user?.id, refreshBookings, refreshNotifications]
  );

  // ===================================================
  // CUSTOMER SUBMITS BOOKING RATING
  // ===================================================

  const submitBookingRating = useCallback(
    async (bookingId, rating, review = "") => {
      if (!user?.id || !bookingId) {
        return {
          success: false,
          message: "Please log in again.",
        };
      }

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return {
          success: false,
          message: "Please select a rating from 1 to 5.",
        };
      }

      try {
        const { error } = await supabase.rpc(
          "homegenix_submit_booking_rating",
          {
            p_booking_id: bookingId,
            p_rating: rating,
            p_review: String(review || "").trim(),
          }
        );

        if (error) throw error;

        await refreshBookings();

        return {
          success: true,
          message: "Thank you! Your rating has been submitted.",
        };
      } catch (error) {
        console.error("Booking rating submission failed:", error);

        return {
          success: false,
          message:
            error?.message ||
            "Unable to submit your rating. Please try again.",
        };
      }
    },
    [user?.id, refreshBookings]
  );

  // ===================================================
  // RESEND BOOKING - LEGACY LOCAL FUNCTION
  // ===================================================

  const resendBooking = useCallback(
    (id, amount, tip = 0) => {
      const newAmount = Number(amount);
      const newTip = Number(tip);

      if (
        !id ||
        !Number.isFinite(newAmount) ||
        newAmount <= 0 ||
        !Number.isFinite(newTip) ||
        newTip < 0
      ) {
        return false;
      }

      const currentBooking = bookingsRef.current.find(
        (booking) => booking.id === id
      );

      if (
        !currentBooking ||
        !["REQUESTED", "REJECTED"].includes(currentBooking.status)
      ) {
        return false;
      }

      const now = new Date().toISOString();

      setBookingsSafe((previous) =>
        previous.map((booking) => {
          if (booking.id !== id) return booking;

          if (
            !["REQUESTED", "REJECTED"].includes(booking.status)
          ) {
            return booking;
          }

          return {
            ...booking,
            amount: newAmount,
            tip: newTip,
            status: "REQUESTED",
            worker: null,
            workerId: null,
            lastRejectedBy: null,
            acceptanceAttempts:
              (booking.acceptanceAttempts || 0) + 1,
            updatedAt: now,
          };
        })
      );

      return true;
    },
    [setBookingsSafe]
  );

  // ===================================================
  // FAVOURITES
  // ===================================================

  const toggleFavourite = useCallback((workerId) => {
    if (workerId === undefined || workerId === null) return;

    setFavourites((previous) =>
      previous.includes(workerId)
        ? previous.filter((id) => id !== workerId)
        : [...previous, workerId]
    );
  }, []);

  const isFavourite = useCallback(
    (workerId) => favourites.includes(workerId),
    [favourites]
  );

  // ===================================================
  // LOGOUT
  // ===================================================

  const logout = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setUser(null);
      setMode(null);
      setFavourites([]);
      setBookingsSafe([]);
      setNotifications([]);

      try {
        localStorage.removeItem(STORAGE_KEYS.user);
        localStorage.removeItem(STORAGE_KEYS.workerProfile);
        localStorage.removeItem(STORAGE_KEYS.mode);
        localStorage.removeItem(STORAGE_KEYS.favourites);
        localStorage.removeItem(STORAGE_KEYS.bookings);
        localStorage.removeItem(STORAGE_KEYS.notifications);
      } catch (storageError) {
        console.error("Unable to clear account data:", storageError);
      }

      return {
        success: true,
        message: "Logged out successfully.",
      };
    } catch (error) {
      console.error("Logout failed:", error);

      return {
        success: false,
        message: error?.message || "Unable to log out.",
      };
    }
  }, [setBookingsSafe]);

  // ===================================================
  // CONTEXT VALUE
  // ===================================================

 const value = {
  user,
  setUser,
  authLoading,

  isAdmin,
  adminLoading,
  loginAdmin,

    registerAccount,
    loginAccount,
    resetPassword,
    updatePassword,

    saveUserProfile,

    mode,
    setMode,

    workerProfile: user?.workerProfile || null,
    saveWorkerProfile,
    getWorkerProfile,

    bookings,
    setBookings: setBookingsSafe,

    addBooking,
    createDirectBooking,
    updateBooking,
    acceptBooking,
    acceptWorkerBooking,
    rejectWorkerBooking,
    markWorkerArrived,
    confirmWorkerArrival,
    verifyBookingCode,
    confirmCustomerServiceStarted,
    requestWorkAuthorization,
    startService,
    completeService,
    submitBookingRating,
    resendBooking,
    refreshBookings,

    notifications,
    setNotifications,
    getNotifications,
    refreshNotifications,

    // Support system
    createSupportTicket,
    refreshSupportTickets,
    getSupportMessages,
    sendSupportMessage,
    updateSupportTicketStatus,

    userNotifications,
    workerNotifications,

    userUnreadCount,
    workerUnreadCount,

    addNotification,
    markNotificationRead,
    markAllNotificationsRead,

    favourites,
    toggleFavourite,
    isFavourite,

    logout,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}
export const useApp = () => useContext(AppContext);