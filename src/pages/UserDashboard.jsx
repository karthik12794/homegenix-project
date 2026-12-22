
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Chatbot from "../components/Chatbot";

import {
  Search,
  Star,
  MapPin,
  Heart,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  BriefcaseBusiness,
  CalendarCheck,
  Activity,
  Users,
  Sparkles,
  X,
  Phone,
  CheckCircle2,
  Mail,
  Send,
  RotateCcw,
  SlidersHorizontal,
  Award,
  ShieldCheck,
} from "lucide-react";

import { services } from "../data/services";
import { workers } from "../data/workers";
import { useApp } from "../context/AppContext";

import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import BookingCard from "../components/BookingCard";
import LocationFilter from "../components/LocationFilter";
import BookingModal from "../components/BookingModal";
import ProfileModal from "../components/ProfileModal";
import NotificationPanel from "../components/NotificationPanel";

const PAGE_SIZE = 8;
const SIDEBAR_WIDTH = 250;

const ACTIVE_STATUSES = [
  "REQUESTED",
  "ACCEPTED",
  "ARRIVED",
  "AUTHORIZATION_REQUESTED",
  "VERIFIED",
  "IN_PROGRESS",
];

const getExperienceNumber = (experience) => {
  const value = Number.parseFloat(experience);
  return Number.isFinite(value) ? value : 0;
};

const getIdentity = (value) => {
  if (value === null || value === undefined) return "";
  return String(value).trim().toLowerCase();
};

export default function UserDashboard() {
  const navigate = useNavigate();

  const {
    user,
    setUser,
    setMode,
    logout,
    bookings,
    addBooking,
    addNotification,
    favourites,
  } = useApp();

  // MAIN VIEWS
  const [currentView, setCurrentView] = useState("home");
  const [selectedProfession, setSelectedProfession] = useState(null);
  const [selectedWorker, setSelectedWorker] = useState(null);

  // PROFESSION PAGINATION
  const [professionPage, setProfessionPage] = useState(0);

  // EMPLOYEE FILTERS
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [distance, setDistance] = useState("all");
  const [sortBy, setSortBy] = useState("rating");
  const [showAvailableOnly, setShowAvailableOnly] = useState(false);

  // MODALS AND SIDEBAR
  const [selectedService, setSelectedService] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // SUPPORT
  const [supportMessage, setSupportMessage] = useState("");
  const [supportSubject, setSupportSubject] = useState("General enquiry");

  // =====================================================
  // WORKER DIRECTORY
  // =====================================================

  const allWorkers = useMemo(() => {
    const directory = [...workers];

    const ownProfile = user?.workerProfile;

    if (
      ownProfile &&
      ownProfile.name &&
      ownProfile.profession
    ) {
      const ownWorker = {
        ...ownProfile,
        id: ownProfile.id || user?.id || user?.username,
        name: ownProfile.name,
        profession: ownProfile.profession,
        available: ownProfile.available !== false,
        rating: ownProfile.rating || 0,
        experience: ownProfile.experience || "New professional",
        distance: ownProfile.distance ?? 0,
        phone: ownProfile.phone || user?.phone || "",
        address:
          ownProfile.address ||
          ownProfile.location ||
          "",
        completedJobs: ownProfile.completedJobs || 0,
        description:
          ownProfile.description ||
          "HOMEGENIX service professional.",
      };

      const existingIndex = directory.findIndex(
        (worker) =>
          getIdentity(worker.id) === getIdentity(ownWorker.id) ||
          (
            getIdentity(worker.name) === getIdentity(ownWorker.name) &&
            getIdentity(worker.profession) ===
              getIdentity(ownWorker.profession)
          )
      );

      if (existingIndex >= 0) {
        directory[existingIndex] = {
          ...directory[existingIndex],
          ...ownWorker,
        };
      } else {
        directory.push(ownWorker);
      }
    }

    return directory;
  }, [user]);

  // =====================================================
  // CUSTOMER BOOKINGS
  // =====================================================

  const userBookings = useMemo(() => {
    const userIdentities = [
      user?.id,
      user?.username,
      user?.email,
    ]
      .map(getIdentity)
      .filter(Boolean);

    return bookings.filter((booking) => {
      const bookingUserId = getIdentity(booking.userId);

      if (
        bookingUserId &&
        userIdentities.includes(bookingUserId)
      ) {
        return true;
      }

      if (!booking.userId) {
        return (
          getIdentity(booking.customer) ===
          getIdentity(user?.name || user?.username)
        );
      }

      return false;
    });
  }, [bookings, user]);

  const recentBookings = useMemo(() => {
    return [...userBookings]
      .sort((a, b) => {
        const dateA = new Date(
          a.createdAt || a.date || 0
        ).getTime();

        const dateB = new Date(
          b.createdAt || b.date || 0
        ).getTime();

        return dateB - dateA;
      })
      .slice(0, 3);
  }, [userBookings]);

  const activeBookingCount = userBookings.filter(
    (booking) =>
      ACTIVE_STATUSES.includes(booking.status)
  ).length;

  const completedBookingCount = userBookings.filter(
    (booking) =>
      ["COMPLETED", "CLOSED"].includes(booking.status)
  ).length;

  // =====================================================
  // PROFESSION PAGINATION
  // =====================================================

  const totalProfessionPages = Math.ceil(
    services.length / PAGE_SIZE
  );

  const visibleProfessions = services.slice(
    professionPage * PAGE_SIZE,
    professionPage * PAGE_SIZE + PAGE_SIZE
  );

  // =====================================================
  // EMPLOYEES FOR SELECTED PROFESSION
  // =====================================================

  const professionWorkers = useMemo(() => {
    if (!selectedProfession) return [];

    const searchText = employeeSearch.trim().toLowerCase();

    const result = allWorkers.filter((worker) => {
      const matchesProfession =
        getIdentity(worker.profession) ===
        getIdentity(selectedProfession.name);

      const workerDistance = Number(worker.distance);

      const matchesDistance =
        distance === "all" ||
        (
          Number.isFinite(workerDistance) &&
          workerDistance <= Number(distance)
        );

      const matchesSearch =
        !searchText ||
        worker.name?.toLowerCase().includes(searchText) ||
        worker.profession?.toLowerCase().includes(searchText) ||
        worker.address?.toLowerCase().includes(searchText) ||
        worker.location?.toLowerCase().includes(searchText);

      const matchesAvailability =
        !showAvailableOnly || worker.available === true;

      return (
        matchesProfession &&
        matchesDistance &&
        matchesSearch &&
        matchesAvailability
      );
    });

    result.sort((a, b) => {
      if (sortBy === "rating") {
        return Number(b.rating || 0) - Number(a.rating || 0);
      }

      if (sortBy === "distance") {
        return (
          Number(a.distance ?? Infinity) -
          Number(b.distance ?? Infinity)
        );
      }

      if (sortBy === "experience") {
        return (
          getExperienceNumber(b.experience) -
          getExperienceNumber(a.experience)
        );
      }

      if (sortBy === "jobs") {
        return (
          Number(b.completedJobs || 0) -
          Number(a.completedJobs || 0)
        );
      }

      return 0;
    });

    return result;
  }, [
    allWorkers,
    selectedProfession,
    employeeSearch,
    distance,
    sortBy,
    showAvailableOnly,
  ]);

  // =====================================================
  // SIDEBAR
  // =====================================================

  const toggleSidebar = () => {
    setSidebarOpen((previous) => !previous);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  // =====================================================
  // OPEN PROFESSION
  // =====================================================

  const openProfession = (service) => {
    setSelectedProfession(service);
    setEmployeeSearch("");
    setDistance("all");
    setSortBy("rating");
    setShowAvailableOnly(false);
    setSelectedWorker(null);
    setCurrentView("employees");
    closeSidebar();

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // =====================================================
  // RETURN HOME
  // =====================================================

  const goHome = () => {
    setCurrentView("home");
    setSelectedProfession(null);
    setSelectedWorker(null);
    closeSidebar();

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // =====================================================
  // RESET FILTERS
  // =====================================================

  const resetEmployeeFilters = () => {
    setEmployeeSearch("");
    setDistance("all");
    setSortBy("rating");
    setShowAvailableOnly(false);
  };

  // =====================================================
  // BOOKING
  // =====================================================

  const handleBooking = async (bookingData) => {
    const serviceName =
      typeof bookingData.service === "string"
        ? bookingData.service
        : bookingData.service?.name ||
          selectedService?.name ||
          "Home Service";

    const selectedWorkerId =
      bookingData.workerId ||
      selectedService?.workerId ||
      null;

    const newBooking = {
      ...bookingData,
      service: serviceName,

      workerId: null,
      worker: null,

      requestedWorkerId: selectedWorkerId,

      userId: user?.id || user?.username || user?.email,

      customer:
        user?.name ||
        user?.username ||
        "Customer",

      status: "REQUESTED",

      amount: Number(bookingData.amount) || 0,
      tip: Number(bookingData.tip) || 0,

      createdAt:
        bookingData.createdAt || new Date().toISOString(),
    };

    const createdBooking = addBooking(newBooking);

    addNotification(
      "Booking request submitted",
      `Your ${serviceName} request has been sent to matching available professionals.`,
      "user"
    );

    setSelectedService(null);
    setSelectedWorker(null);

    return createdBooking;
  };

  // =====================================================
  // BOOK A PARTICULAR EMPLOYEE
  // =====================================================

  const bookSelectedWorker = (worker) => {
    if (!worker.available) return;

    setSelectedWorker(null);

    setSelectedService({
      name: worker.profession,
      workerId: worker.id,
    });
  };

  // =====================================================
  // CUSTOMER PROFILE
  // =====================================================

  const handleProfileSave = (updatedProfile) => {
    setUser((previous) => ({
      ...previous,
      ...updatedProfile,
    }));

    addNotification(
      "Profile updated",
      "Your HOMEGENIX profile has been updated successfully.",
      "user"
    );

    setShowProfile(false);
  };

  // =====================================================
  // SWITCH MODE
  // =====================================================

  const switchMode = () => {
    setMode(null);
    navigate("/mode-selection");
  };

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Unable to logout. Please try again.");
    }
  };

  // =====================================================
  // SUPPORT EMAIL
  // =====================================================

  const sendSupportEmail = (event) => {
    event.preventDefault();

    if (!supportMessage.trim()) {
      alert("Please describe your issue before sending.");
      return;
    }

    const subject = encodeURIComponent(
      `HOMEGENIX Support - ${supportSubject}`
    );

    const body = encodeURIComponent(
      `Customer: ${user?.name || user?.username || "Customer"}\n` +
      `Email/Username: ${user?.email || user?.username || "Not provided"}\n\n` +
      `Issue details:\n${supportMessage}`
    );

    window.location.href =
      `mailto:kandimallakarthik4@gmail.com?subject=${subject}&body=${body}`;
  };

  // =====================================================
  // SIDEBAR NAVIGATION
  // =====================================================

  const handleSidebarNavigation = (page) => {
    closeSidebar();

    if (page === "dashboard") {
      goHome();
      navigate("/user");
    } else if (page === "support") {
      setCurrentView("support");

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } else if (page === "profile") {
      navigate("/user/profile");
    } else if (page === "workers") {
      setCurrentView("home");

      setTimeout(() => {
        document.getElementById("hg-professions")?.scrollIntoView({
          behavior: "smooth",
        });
      }, 100);
    } else if (page === "history") {
      navigate("/user/history");
    }
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div
      className={`dashboard-layout hg-customer-dashboard ${
        sidebarOpen ? "hg-sidebar-open" : "hg-sidebar-closed"
      }`}
    >
      <style>{`
        .hg-customer-dashboard .hg-customer-main {
          margin-left: 0 !important;
          width: 100% !important;
          max-width: 100% !important;
          box-sizing: border-box;
          transition:
            margin-left 0.32s ease,
            width 0.32s ease,
            padding 0.32s ease;
          min-width: 0;
        }

        .hg-customer-dashboard.hg-sidebar-open .hg-customer-main {
          margin-left: ${SIDEBAR_WIDTH}px !important;
          width: calc(100% - ${SIDEBAR_WIDTH}px) !important;
        }

        .hg-customer-dashboard .hg-view-page {
          width: 100%;
          max-width: 100%;
          min-width: 0;
          box-sizing: border-box;
        }

        .hg-customer-dashboard .hg-employee-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fit,
            minmax(min(100%, 250px), 1fr)
          );
          gap: 22px;
          width: 100%;
          min-width: 0;
          align-items: stretch;
          transition: grid-template-columns 0.3s ease;
        }

        .hg-customer-dashboard .hg-employee-card {
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
        }

        .hg-customer-dashboard .hg-profession-page-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fit,
            minmax(min(100%, 230px), 1fr)
          );
          gap: 20px;
          width: 100%;
          min-width: 0;
        }

        .hg-customer-dashboard .hg-employee-toolbar {
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
        }

        .hg-customer-dashboard .hg-employee-hero {
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
        }

        .hg-customer-dashboard .hg-customer-stats {
          width: 100%;
          box-sizing: border-box;
        }

        .hg-customer-dashboard .hg-video-hero {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          display: flex;
          align-items: center;
          border-radius: 28px;
          background: #142847;
          min-height: 375px;
          box-sizing: border-box;
        }

        .hg-customer-dashboard .hg-hero-background-video {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          z-index: -2;
          pointer-events: none;
        }

        .hg-customer-dashboard .hg-hero-video-overlay {
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          background: linear-gradient(
            90deg,
            rgba(13, 29, 55, 0.86) 0%,
            rgba(15, 35, 65, 0.65) 42%,
            rgba(15, 35, 65, 0.16) 100%
          );
        }

        .hg-customer-dashboard .hg-video-hero .hg-hero-content {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 720px;
          padding: 35px 0;
          box-sizing: border-box;
        }

        .hg-customer-dashboard .hg-video-hero .hg-hero-book-button {
          position: relative;
          z-index: 5;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-top: 20px;
          background: linear-gradient(110deg, #3298ff, #526df5);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.22);
          box-shadow:
            0 0 18px rgba(48, 135, 255, 0.28),
            0 8px 25px rgba(48, 135, 255, 0.25);
          transition:
            transform 0.25s ease,
            box-shadow 0.25s ease;
        }

        .hg-customer-dashboard .hg-video-hero .hg-hero-book-button:hover {
          transform: translateY(-3px);
          box-shadow:
            0 0 25px rgba(48, 155, 255, 0.55),
            0 12px 30px rgba(48, 135, 255, 0.4);
        }

        .hg-customer-dashboard .hg-hero-feature-row {
          position: relative;
          z-index: 4;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin-top: 24px;
          width: 100%;
        }

        .hg-customer-dashboard .hg-hero-feature {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          min-height: 48px;
          padding: 0 17px;
          border: 1px solid rgba(116, 190, 255, 0.42);
          border-radius: 14px;
          color: #eef8ff;
          background: rgba(12, 37, 72, 0.72);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          box-shadow:
            0 0 10px rgba(48, 153, 255, 0.20),
            0 0 22px rgba(48, 153, 255, 0.12),
            inset 0 0 12px rgba(94, 184, 255, 0.08);
          transition:
            transform 0.28s ease,
            border-color 0.28s ease,
            box-shadow 0.28s ease,
            background 0.28s ease;
          animation: hgFeatureGlow 3s ease-in-out infinite;
        }

        .hg-customer-dashboard .hg-hero-feature:hover {
          transform: translateY(-4px);
          border-color: rgba(112, 213, 255, 0.9);
          background: rgba(15, 53, 94, 0.88);
          box-shadow:
            0 0 12px rgba(48, 171, 255, 0.55),
            0 0 28px rgba(48, 153, 255, 0.35),
            0 0 45px rgba(48, 153, 255, 0.15),
            inset 0 0 15px rgba(94, 184, 255, 0.14);
        }

        .hg-customer-dashboard .hg-hero-feature-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          flex-shrink: 0;
          border-radius: 9px;
          color: #7bdcff;
          background: rgba(65, 171, 255, 0.16);
          box-shadow: 0 0 13px rgba(72, 190, 255, 0.25);
        }

        .hg-customer-dashboard .hg-hero-feature-icon.experts {
          color: #ffd875;
          background: rgba(255, 190, 74, 0.13);
          box-shadow: 0 0 13px rgba(255, 190, 74, 0.22);
        }

        .hg-customer-dashboard .hg-hero-feature span {
          color: #f1f8ff;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.2px;
          white-space: nowrap;
        }

        .hg-customer-dashboard .hg-hero-feature:nth-child(2) {
          animation-delay: 1.5s;
        }

        @keyframes hgFeatureGlow {
          0%, 100% {
            box-shadow:
              0 0 10px rgba(48, 153, 255, 0.20),
              0 0 22px rgba(48, 153, 255, 0.12),
              inset 0 0 12px rgba(94, 184, 255, 0.08);
          }
          50% {
            box-shadow:
              0 0 14px rgba(48, 153, 255, 0.36),
              0 0 28px rgba(48, 153, 255, 0.20),
              inset 0 0 15px rgba(94, 184, 255, 0.12);
          }
        }

        @media (max-width: 900px) {
          .hg-customer-dashboard.hg-sidebar-open .hg-customer-main {
            margin-left: 0 !important;
            width: 100% !important;
          }
        }

        @media (max-width: 600px) {
          .hg-customer-dashboard .hg-employee-grid {
            grid-template-columns: repeat(
              auto-fit,
              minmax(min(100%, 220px), 1fr)
            );
            gap: 14px;
          }

          .hg-customer-dashboard .hg-profession-page-grid {
            grid-template-columns: repeat(
              auto-fit,
              minmax(min(100%, 210px), 1fr)
            );
            gap: 14px;
          }

          .hg-customer-dashboard .hg-video-hero {
            min-height: 410px;
            border-radius: 20px;
            align-items: flex-start;
          }

          .hg-customer-dashboard .hg-video-hero .hg-hero-content {
            padding: 30px 0;
          }

          .hg-customer-dashboard .hg-hero-background-video {
            object-position: 65% center;
          }

          .hg-customer-dashboard .hg-hero-video-overlay {
            background: linear-gradient(
              90deg,
              rgba(13, 29, 55, 0.92),
              rgba(13, 29, 55, 0.70)
            );
          }

          .hg-customer-dashboard .hg-hero-feature-row {
            gap: 10px;
            margin-top: 20px;
          }

          .hg-customer-dashboard .hg-hero-feature {
            min-height: 44px;
            padding: 0 12px;
            gap: 8px;
          }

          .hg-customer-dashboard .hg-hero-feature span {
            font-size: 12px;
          }
        }

        @media (max-width: 380px) {
          .hg-customer-dashboard .hg-hero-feature-row {
            flex-direction: column;
            align-items: flex-start;
          }

          .hg-customer-dashboard .hg-hero-feature {
            width: fit-content;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .hg-customer-dashboard .hg-hero-feature {
            animation: none;
          }

          .hg-customer-dashboard .hg-hero-feature,
          .hg-customer-dashboard .hg-hero-book-button {
            transition: none;
          }
        }
      `}</style>

      {/* NAVBAR */}
      <Navbar
        user={user}
        mode="user"
        sidebarOpen={sidebarOpen}
        onProfileClick={() => navigate("/user/profile")}
        onNotificationClick={() => setShowNotifications(true)}
        onMenuClick={toggleSidebar}
        onSwitchMode={switchMode}
        onLogout={handleLogout}
      />

      {/* SIDEBAR */}
      <Sidebar
        mode="user"
        activePage={
          currentView === "support"
            ? "support"
            : currentView === "home"
              ? "dashboard"
              : "workers"
        }
        open={sidebarOpen}
        onClose={closeSidebar}
        onNavigate={handleSidebarNavigation}
      />

      {/* MAIN CONTENT */}
      <main className="dashboard-main hg-customer-main">
        <AnimatePresence mode="wait">

          {/* HOME DASHBOARD */}
          {currentView === "home" && (
            <motion.div
              key="home"
              className="hg-view-page"
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -35 }}
              transition={{ duration: 0.35 }}
            >
              {/* HERO VIDEO */}
              <section className="hg-customer-hero hg-video-hero">
                <video
                  className="hg-hero-background-video"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  aria-hidden="true"
                >
                  <source
                    src="/videos/banner.mp4"
                    type="video/mp4"
                  />
                </video>

                <div className="hg-hero-video-overlay" />

                <div className="hg-hero-content">
                  <span className="hg-hero-eyebrow">
                    <Sparkles size={15} />
                    YOUR HOME, OUR PRIORITY
                  </span>

                  <h1>
                    Hello, {user?.name?.split(" ")[0] || "there"}!
                  </h1>

                  <p>
                    Your home deserves the best care.
                    Find the right professional for every need.
                  </p>

                  <button
                    type="button"
                    className="hg-hero-book-button"
                    onClick={() =>
                      document.getElementById("hg-professions")?.scrollIntoView({
                        behavior: "smooth",
                      })
                    }
                  >
                    Explore Professionals
                    <ArrowRight size={18} />
                  </button>

                  <div className="hg-hero-feature-row">
                    <div className="hg-hero-feature">
                      <div className="hg-hero-feature-icon experts">
                        <Star size={17} />
                      </div>
                      <span>Trusted Experts</span>
                    </div>

                    <div className="hg-hero-feature">
                      <div className="hg-hero-feature-icon">
                        <CheckCircle2 size={17} />
                      </div>
                      <span>Easy Booking</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* STATISTICS */}
              <section className="hg-customer-stats">
                <div className="hg-customer-stat">
                  <div className="hg-stat-icon blue">
                    <CalendarCheck size={21} />
                  </div>
                  <div>
                    <span>Total Bookings</span>
                    <strong>{userBookings.length}</strong>
                  </div>
                </div>

                <div className="hg-customer-stat">
                  <div className="hg-stat-icon violet">
                    <Heart size={21} />
                  </div>
                  <div>
                    <span>Favourite Workers</span>
                    <strong>{favourites.length}</strong>
                  </div>
                </div>

                <div className="hg-customer-stat">
                  <div className="hg-stat-icon cyan">
                    <Activity size={21} />
                  </div>
                  <div>
                    <span>Active Bookings</span>
                    <strong>{activeBookingCount}</strong>
                  </div>
                </div>

                <div className="hg-customer-stat">
                  <div className="hg-stat-icon green">
                    <BriefcaseBusiness size={21} />
                  </div>
                  <div>
                    <span>Completed Services</span>
                    <strong>{completedBookingCount}</strong>
                  </div>
                </div>
              </section>

              {/* PROFESSION CATALOGUE */}
              <section
                id="hg-professions"
                className="dashboard-section hg-service-section"
              >
                <div className="hg-section-title">
                  <div>
                    <span className="hg-section-eyebrow">
                      DISCOVER HOME SERVICES
                    </span>

                    <h2>What does your home need?</h2>

                    <p>
                      Choose a profession to explore its available employees.
                    </p>
                  </div>

                  <div className="hg-page-counter">
                    <span>
                      Page {professionPage + 1} of {totalProfessionPages}
                    </span>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={professionPage}
                    className="hg-profession-page-grid"
                    initial={{
                      opacity: 0,
                      rotateY: professionPage > 0 ? 18 : -18,
                      x: professionPage > 0 ? 45 : -45,
                    }}
                    animate={{
                      opacity: 1,
                      rotateY: 0,
                      x: 0,
                    }}
                    exit={{
                      opacity: 0,
                      rotateY: professionPage > 0 ? -18 : 18,
                      x: professionPage > 0 ? -45 : 45,
                    }}
                    transition={{ duration: 0.45 }}
                  >
                    {visibleProfessions.map((service, index) => (
                      <motion.button
                        type="button"
                        key={service.id}
                        className="hg-profession-card"
                        onClick={() => openProfession(service)}
                        initial={{ opacity: 0, y: 25 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: index * 0.045,
                          duration: 0.3,
                        }}
                        whileHover={{ y: -8, scale: 1.025 }}
                        whileTap={{ scale: 0.97 }}
                      >
                        <div className="hg-profession-card-top">
                          <div className="hg-profession-icon">
                            {service.icon}
                          </div>

                          <span className="hg-profession-arrow">
                            <ArrowRight size={19} />
                          </span>
                        </div>

                        <h3>{service.name}</h3>
                        <p>{service.description}</p>

                        <div className="hg-profession-card-bottom">
                          <span>Explore professionals</span>
                          <span className="hg-profession-dot" />
                        </div>
                      </motion.button>
                    ))}
                  </motion.div>
                </AnimatePresence>

                <div className="hg-profession-pagination">
                  <button
                    type="button"
                    disabled={professionPage === 0}
                    onClick={() =>
                      setProfessionPage((page) =>
                        Math.max(0, page - 1)
                      )
                    }
                  >
                    <ChevronLeft size={19} />
                    Previous
                  </button>

                  <div className="hg-pagination-dots">
                    {Array.from(
                      { length: totalProfessionPages },
                      (_, index) => (
                        <button
                          type="button"
                          key={index}
                          aria-label={`Go to page ${index + 1}`}
                          className={
                            professionPage === index ? "active" : ""
                          }
                          onClick={() => setProfessionPage(index)}
                        />
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={
                      professionPage >= totalProfessionPages - 1
                    }
                    onClick={() =>
                      setProfessionPage((page) =>
                        Math.min(totalProfessionPages - 1, page + 1)
                      )
                    }
                  >
                    Next
                    <ChevronRight size={19} />
                  </button>
                </div>
              </section>

              {/* RECENT BOOKINGS */}
              <section className="dashboard-section hg-recent-section">
                <div className="hg-section-title hg-recent-heading">
                  <div>
                    <span className="hg-section-eyebrow">
                      YOUR ACTIVITY
                    </span>
                    <h2>Recent Bookings</h2>
                    <p>
                      Keep track of your home service requests.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="hg-view-all"
                    onClick={() => navigate("/user/history")}
                  >
                    View All
                    <ArrowRight size={16} />
                  </button>
                </div>

                <div className="bookings-list">
                  {recentBookings.length > 0 ? (
                    recentBookings.map((booking) => (
                      <BookingCard
                        key={booking.id}
                        booking={booking}
                      />
                    ))
                  ) : (
                    <div className="hg-booking-empty">
                      <CalendarCheck size={30} />
                      <h3>Your booking journey starts here</h3>
                      <p>
                        Choose a profession and book your first service.
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </motion.div>
          )}

          {/* EMPLOYEE LISTING PAGE */}
          {currentView === "employees" && selectedProfession && (
            <motion.div
              key={`employees-${selectedProfession.id}`}
              className="hg-view-page hg-employee-page"
              initial={{ opacity: 0, x: 55 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -55 }}
              transition={{ duration: 0.4 }}
            >
              <button
                type="button"
                className="hg-back-button"
                onClick={goHome}
              >
                <ArrowLeft size={19} />
                Back to Professions
              </button>

              <div className="hg-employee-hero">
                <div className="hg-employee-hero-icon">
                  {selectedProfession.icon}
                </div>

                <div>
                  <span className="hg-section-eyebrow">
                    HOMEGENIX PROFESSIONAL DIRECTORY
                  </span>

                  <h1>{selectedProfession.name} Professionals</h1>

                  <p>
                    Explore employee profiles, compare experience
                    and ratings, and choose your professional.
                  </p>
                </div>

                <div className="hg-employee-total">
                  <Users size={21} />
                  <strong>{professionWorkers.length}</strong>
                  <span>Employees</span>
                </div>
              </div>

              {/* FILTER TOOLBAR */}
              <div className="hg-employee-toolbar">
                <div className="hg-worker-search">
                  <Search size={19} />

                  <input
                    type="search"
                    value={employeeSearch}
                    onChange={(event) =>
                      setEmployeeSearch(event.target.value)
                    }
                    placeholder="Search employee or address..."
                  />

                  {employeeSearch && (
                    <button
                      type="button"
                      onClick={() => setEmployeeSearch("")}
                      aria-label="Clear search"
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>

                <LocationFilter
                  value={distance}
                  onChange={setDistance}
                />

                <div className="hg-sort-filter">
                  <SlidersHorizontal size={17} />

                  <select
                    value={sortBy}
                    onChange={(event) =>
                      setSortBy(event.target.value)
                    }
                    aria-label="Sort employees"
                  >
                    <option value="rating">Top Rated</option>
                    <option value="distance">Nearest First</option>
                    <option value="experience">Most Experienced</option>
                    <option value="jobs">Most Jobs Completed</option>
                  </select>
                </div>
              </div>

              {/* FILTER ACTIONS */}
              <div className="hg-employee-filter-actions">
                <button
                  type="button"
                  className={showAvailableOnly ? "active" : ""}
                  onClick={() =>
                    setShowAvailableOnly((value) => !value)
                  }
                >
                  <CheckCircle2 size={16} />
                  Available Only
                </button>

                <button
                  type="button"
                  onClick={resetEmployeeFilters}
                >
                  <RotateCcw size={15} />
                  Reset Filters
                </button>

                <span>
                  Showing {professionWorkers.length} employees
                </span>
              </div>

              {/* EMPLOYEE CARDS */}
              {professionWorkers.length > 0 ? (
                <motion.div
                  className="hg-employee-grid"
                  layout
                >
                  {professionWorkers.map((worker, index) => (
                    <motion.button
                      type="button"
                      key={worker.id || `${worker.name}-${index}`}
                      className="hg-employee-card"
                      onClick={() => setSelectedWorker(worker)}
                      initial={{ opacity: 0, y: 25 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: Math.min(index * 0.025, 0.3),
                        duration: 0.3,
                      }}
                      whileHover={{ y: -7, scale: 1.015 }}
                      whileTap={{ scale: 0.98 }}
                      layout
                    >
                      <div className="hg-employee-photo-wrap">
                        <img
                          src={
                            worker.photo ||
                            `https://randomuser.me/api/portraits/men/${
                              Math.abs(
                                Number(worker.id) || index
                              ) % 100
                            }.jpg`
                          }
                          alt={worker.name}
                          className="hg-employee-photo"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />

                        <span
                          className={
                            worker.available
                              ? "hg-employee-status available"
                              : "hg-employee-status unavailable"
                          }
                        >
                          {worker.available
                            ? "Available"
                            : "Unavailable"}
                        </span>

                        <span className="hg-employee-open">
                          <ArrowRight size={18} />
                        </span>
                      </div>

                      <div className="hg-employee-card-content">
                        <div className="hg-employee-name-row">
                          <h3>{worker.name}</h3>

                          <span className="hg-employee-rating">
                            <Star size={14} fill="currentColor" />
                            {worker.rating || "New"}
                          </span>
                        </div>

                        <p className="hg-employee-profession">
                          {worker.profession}
                        </p>

                        <div className="hg-employee-mini-details">
                          <span>
                            <BriefcaseBusiness size={15} />
                            {worker.experience || "Experience not listed"}
                          </span>

                          <span>
                            <MapPin size={15} />
                            {worker.distance ?? "—"} km
                          </span>
                        </div>

                        <div className="hg-employee-card-footer">
                          <span>View Profile</span>
                          <ArrowRight size={16} />
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </motion.div>
              ) : (
                <div className="hg-worker-empty">
                  <Search size={30} />
                  <h3>No employees match your filters</h3>
                  <p>
                    Try increasing the distance or changing your search.
                  </p>

                  <button
                    type="button"
                    onClick={resetEmployeeFilters}
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* HELP AND SUPPORT */}
          {currentView === "support" && (
            <motion.div
              key="support"
              className="hg-view-page hg-support-page"
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -30 }}
            >
              <button
                type="button"
                className="hg-back-button"
                onClick={goHome}
              >
                <ArrowLeft size={19} />
                Back to Dashboard
              </button>

              <div className="hg-support-card">
                <div className="hg-support-icon">
                  <Mail size={30} />
                </div>

                <span className="hg-section-eyebrow">
                  WE ARE HERE TO HELP
                </span>

                <h1>Help & Support</h1>

                <p>
                  Tell us about your problem or question.
                  Our support team can receive your message by email.
                </p>

                <form onSubmit={sendSupportEmail}>
                  <label>Subject</label>

                  <select
                    value={supportSubject}
                    onChange={(event) =>
                      setSupportSubject(event.target.value)
                    }
                  >
                    <option>General enquiry</option>
                    <option>Booking issue</option>
                    <option>Payment issue</option>
                    <option>Employee issue</option>
                    <option>Account issue</option>
                    <option>Technical problem</option>
                  </select>

                  <label>Describe your issue</label>

                  <textarea
                    rows={6}
                    value={supportMessage}
                    onChange={(event) =>
                      setSupportMessage(event.target.value)
                    }
                    placeholder="Explain what happened and how we can help..."
                    required
                  />

                  <button type="submit">
                    <Send size={17} />
                    Send Support Email
                  </button>
                </form>

                <div className="hg-support-contact">
                  <Mail size={17} />
                  <span>Support email:</span>
                  <strong>kandimallakarthik4@gmail.com</strong>
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* EMPLOYEE PROFILE POPUP */}
      <AnimatePresence>
        {selectedWorker && (
          <motion.div
            className="hg-profile-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedWorker(null)}
          >
            <motion.div
              className="hg-worker-profile-modal"
              initial={{ opacity: 0, scale: 0.82, y: 35 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.88, y: 25 }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 24,
              }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="hg-profile-close"
                onClick={() => setSelectedWorker(null)}
                aria-label="Close profile"
              >
                <X size={21} />
              </button>

              <div className="hg-profile-photo-section">
                <img
                  src={
                    selectedWorker.photo ||
                    `https://randomuser.me/api/portraits/men/${
                      Math.abs(Number(selectedWorker.id) || 0) % 100
                    }.jpg`
                  }
                  alt={selectedWorker.name}
                  className="hg-profile-photo"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />

                <span
                  className={
                    selectedWorker.available
                      ? "hg-profile-availability available"
                      : "hg-profile-availability unavailable"
                  }
                >
                  {selectedWorker.available
                    ? "Available for booking"
                    : "Currently unavailable"}
                </span>
              </div>

              <div className="hg-profile-details">
                <span className="hg-section-eyebrow">
                  HOMEGENIX PROFESSIONAL
                </span>

                <h2>{selectedWorker.name}</h2>

                <p className="hg-profile-profession">
                  {selectedWorker.profession}
                </p>

                <div className="hg-profile-rating">
                  <Star size={18} fill="currentColor" />
                  <strong>{selectedWorker.rating || "New"}</strong>
                  <span>Customer rating</span>
                </div>

                <div className="hg-profile-information">
                  <div className="hg-profile-info-row">
                    <div><Phone size={18} /></div>
                    <section>
                      <span>Phone Number</span>
                      <strong>
                        {selectedWorker.phone || "Not provided"}
                      </strong>
                    </section>
                  </div>

                  <div className="hg-profile-info-row">
                    <div><BriefcaseBusiness size={18} /></div>
                    <section>
                      <span>Experience</span>
                      <strong>
                        {selectedWorker.experience || "Not provided"}
                      </strong>
                    </section>
                  </div>

                  <div className="hg-profile-info-row">
                    <div><MapPin size={18} /></div>
                    <section>
                      <span>Address</span>
                      <strong>
                        {selectedWorker.address ||
                          selectedWorker.location ||
                          "Not provided"}
                      </strong>
                    </section>
                  </div>

                  <div className="hg-profile-info-row">
                    <div><Award size={18} /></div>
                    <section>
                      <span>Completed Jobs</span>
                      <strong>
                        {selectedWorker.completedJobs || 0} services
                      </strong>
                    </section>
                  </div>

                  <div className="hg-profile-info-row">
                    <div><ShieldCheck size={18} /></div>
                    <section>
                      <span>About Professional</span>
                      <strong>
                        {selectedWorker.description ||
                          "Home service professional."}
                      </strong>
                    </section>
                  </div>
                </div>

                <button
                  type="button"
                  className="hg-profile-book-button"
                  disabled={!selectedWorker.available}
                  onClick={() => bookSelectedWorker(selectedWorker)}
                >
                  {selectedWorker.available
                    ? "Book This Professional"
                    : "Currently Unavailable"}

                  <ArrowRight size={18} />
                </button>

                <p className="hg-demo-disclaimer">
                  Sample employee profile for HOMEGENIX demonstration.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BOOKING MODAL */}
      {selectedService && (
        <BookingModal
          service={selectedService}
          onClose={() => setSelectedService(null)}
          onSubmit={handleBooking}
        />
      )}

      {/* CUSTOMER PROFILE */}
      {showProfile && (
        <ProfileModal
          user={user}
          onClose={() => setShowProfile(false)}
          onSave={handleProfileSave}
        />
      )}

      {/* CUSTOMER NOTIFICATIONS */}
      {showNotifications && (
        <NotificationPanel
          mode="user"
          onClose={() => setShowNotifications(false)}
        />
      )}

      <Chatbot />
    </div>
  );
}
