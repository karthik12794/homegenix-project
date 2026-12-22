
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { supabase } from "../lib/supabase";

import { bookings as initialBookings } from "../data/bookings";
import { notifications as initialNotifications } from "../data/notifications";

const AppContext = createContext(null);

// =====================================================
// LOCAL STORAGE
// =====================================================

const STORAGE_KEYS = {
  user: "homegenix_user",
  workerProfile: "homegenix_worker_profile",
  mode: "homegenix_mode",
  bookings: "homegenix_bookings",
  notifications: "homegenix_notifications",
  favourites: "homegenix_favourites",
};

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

// =====================================================
// WORKER DATABASE MAPPING
// =====================================================

const mapDatabaseWorkerProfile = (row) => {
  if (!row) return null;

  return {
    id: row.id,
    userId: row.user_id,
    name: row.name || "",
    profession: row.profession || "",
    experience: row.experience ?? 0,
    description: row.description || "",
    location: row.location || "",
    phone: row.phone || "",
    photo: row.photo || "",
    qrImage: row.qr_image || "",
    available: row.available ?? true,
    storageSource: "supabase",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

// =====================================================
// SUPABASE USER HELPERS
// =====================================================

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

// Old notifications without a role become customer notifications.
const prepareNotifications = (items) => {
  if (!Array.isArray(items)) return [];

  return items.map((item) => ({
    ...item,
    role: item.role === "worker" ? "worker" : "user",
  }));
};

// =====================================================
// APP PROVIDER
// =====================================================

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);

  const [authLoading, setAuthLoading] = useState(true);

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
      typeof action === "function"
        ? action(previous)
        : action;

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
          session?.user
            ? prepareAuthUser(session.user)
            : null
        );
      } catch (error) {
        console.error("Unable to restore Supabase session:", error);

        if (mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    };

    loadSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // ===================================================
  // LOAD SUPABASE WORKER PROFILE AFTER LOGIN
  // ===================================================

  useEffect(() => {
    if (!user?.id) return;

    if (user.workerProfile) return;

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
            previousUser.workerProfile
          ) {
            return previousUser;
          }

          return {
            ...previousUser,
            workerProfile: profile,
          };
        });
      } catch (error) {
        console.error(
          "Unable to load worker profile from Supabase:",
          error
        );
      }
    };

    loadWorkerProfile();

    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.workerProfile]);

  // ===================================================
  // ACCOUNT REGISTRATION - SUPABASE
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

      return {
        success: false,
        message,
      };
    }
  }, []);

  // ===================================================
  // LOGIN - SUPABASE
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
  // FORGOT PASSWORD - EMAIL RECOVERY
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
      const { error } =
        await supabase.auth.resetPasswordForEmail(
          normalizedEmail,
          {
            redirectTo: window.location.origin,
          }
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
  // UPDATE PASSWORD AFTER EMAIL RECOVERY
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
      const { error } = await supabase.auth.updateUser({
        password,
      });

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
  // SAVE CUSTOMER PROFILE - SUPABASE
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

        // Preserve an existing photo unless a new photo is supplied.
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

  // ===================================================
  // SAVE OTHER DATA
  // ===================================================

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
  // WORKER PROFILE HELPERS - HYBRID STORAGE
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
          Boolean(
            currentProfile.profession ||
            currentProfile.name
          );

        // Existing demo profiles remain local.
        if (isExistingLocalProfile) {
          const localProfile = {
            ...currentProfile,
            ...profile,
            storageSource: "local",
          };

          setUser((previousUser) => {
            if (
              !previousUser ||
              previousUser.id !== user.id
            ) {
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

        // New profiles and existing Supabase profiles.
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
          .upsert(databaseProfile, {
            onConflict: "user_id",
          })
          .select()
          .single();

        if (error) throw error;

        const savedProfile = {
          ...mapDatabaseWorkerProfile(data),
          completedJobs: profile.completedJobs || 0,
          rating: profile.rating || "",
        };

        setUser((previousUser) => {
          if (
            !previousUser ||
            previousUser.id !== user.id
          ) {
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

  const getWorkerProfile = useCallback(() => {
    return user?.workerProfile || null;
  }, [user]);

  // ===================================================
  // ROLE-SPECIFIC NOTIFICATIONS
  // ===================================================

  const getNotifications = useCallback(
    (role) => {
      const selectedRole =
        role === "worker" ? "worker" : "user";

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
        id: `${Date.now()}-${Math.floor(
          Math.random() * 10000
        )}`,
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
    (id, role) => {
      setNotifications((previous) =>
        previous.map((notification) => {
          if (notification.id !== id) return notification;

          if (
            role &&
            notification.role !== role
          ) {
            return notification;
          }

          return {
            ...notification,
            read: true,
          };
        })
      );
    },
    []
  );

  const markAllNotificationsRead = useCallback(
    (role) => {
      setNotifications((previous) =>
        previous.map((notification) => {
          if (
            role &&
            notification.role !== role
          ) {
            return notification;
          }

          return {
            ...notification,
            read: true,
          };
        })
      );
    },
    []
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
  // BOOKING MANAGEMENT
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
        id: `HG${Date.now()}${Math.floor(
          Math.random() * 10000
        )}`,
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
  // FIRST WORKER ACCEPTANCE
  // ===================================================

  const acceptBooking = useCallback(
    (id, worker) => {
      if (!id || !worker?.id) return false;

      const currentBooking = bookingsRef.current.find(
        (booking) => booking.id === id
      );

      if (
        !currentBooking ||
        currentBooking.status !== "REQUESTED" ||
        currentBooking.workerId
      ) {
        return false;
      }

      const now = new Date().toISOString();

      setBookingsSafe((previous) => {
        const booking = previous.find(
          (item) => item.id === id
        );

        if (
          !booking ||
          booking.status !== "REQUESTED" ||
          booking.workerId
        ) {
          return previous;
        }

        return previous.map((item) =>
          item.id === id
            ? {
                ...item,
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
            : item
        );
      });

      return true;
    },
    [setBookingsSafe]
  );

  // ===================================================
  // RESEND BOOKING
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
        !["REQUESTED", "REJECTED"].includes(
          currentBooking.status
        )
      ) {
        return false;
      }

      const now = new Date().toISOString();

      setBookingsSafe((previous) =>
        previous.map((booking) => {
          if (booking.id !== id) return booking;

          if (
            !["REQUESTED", "REJECTED"].includes(
              booking.status
            )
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
    if (workerId === undefined || workerId === null) {
      return;
    }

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
  // LOGOUT - SUPABASE
  // ===================================================

  const logout = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setUser(null);
      setMode(null);
      setFavourites([]);

      try {
        localStorage.removeItem(STORAGE_KEYS.user);
        localStorage.removeItem(STORAGE_KEYS.workerProfile);
        localStorage.removeItem(STORAGE_KEYS.mode);
        localStorage.removeItem(STORAGE_KEYS.favourites);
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
  }, []);

  // ===================================================
  // CONTEXT VALUE
  // ===================================================

  const value = {
    user,
    setUser,
    authLoading,

    registerAccount,
    loginAccount,
    resetPassword,
    updatePassword,

    // Customer profile persistence
    saveUserProfile,

    mode,
    setMode,

    workerProfile: user?.workerProfile || null,
    saveWorkerProfile,
    getWorkerProfile,

    bookings,
    setBookings: setBookingsSafe,

    addBooking,
    updateBooking,
    acceptBooking,
    resendBooking,

    notifications,
    setNotifications,
    getNotifications,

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

// =====================================================
// CUSTOM HOOK
// =====================================================

export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error(
      "useApp must be used inside AppProvider"
    );
  }

  return context;
}
