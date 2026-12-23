
import Chatbot from "../components/Chatbot";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";

import {
  Wallet,
  BriefcaseBusiness,
  CheckCircle,
  Clock,
  UserRound,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Settings,
} from "lucide-react";

import { useApp } from "../context/useApp";
import { supabase } from "../lib/supabase";

import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import BookingCard from "../components/BookingCard";
import WorkerNotifications from "../components/WorkerNotifications";
import QRCodeModal from "../components/QRCodeModal";

const ACTIVE_STATUSES = [
  "ACCEPTED",
  "ARRIVED",
  "AUTHORIZATION_REQUESTED",
  "VERIFIED",
  "SERVICE_STARTED",
  "IN_PROGRESS",
];

const COMPLETED_STATUSES = ["COMPLETED", "CLOSED"];

export default function WorkerDashboard() {
  const navigate = useNavigate();

  const {
    user,
    setMode,
    logout,
    bookings,
    acceptBooking,
    updateBooking,
    completeService,
  } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  // Payment confirmation state
  const [paymentBooking, setPaymentBooking] = useState(null);
  const [paymentLoading, setPaymentLoading] = useState(false);

  const workerProfile = user?.workerProfile || {};

  const hasWorkerProfile = Boolean(
    workerProfile.name?.trim() &&
    workerProfile.profession?.trim()
  );

  const workerName =
    workerProfile.name?.trim() ||
    user?.name?.trim() ||
    user?.username?.trim() ||
    "Worker";

  const profession = workerProfile.profession?.trim() || "";

  // workerProfile.userId is the authenticated Supabase user ID.
  const workerId = workerProfile.userId || user?.id || null;

  const available = workerProfile.available !== false;

  // =====================================================
  // BOOKING OWNERSHIP
  // =====================================================

  const belongsToWorker = (booking) => {
    return (
      Boolean(workerId) &&
      Boolean(booking.workerId) &&
      String(booking.workerId) === String(workerId)
    );
  };

  // =====================================================
  // INCOMING REQUESTS
  // =====================================================

  const incomingRequests = useMemo(() => {
    if (!hasWorkerProfile || !workerId) return [];

    return bookings.filter((booking) => {
      return (
        booking.status === "REQUESTED" &&
        Boolean(booking.workerId) &&
        String(booking.workerId) === String(workerId)
      );
    });
  }, [bookings, workerId, hasWorkerProfile]);

  // =====================================================
  // ACTIVE JOBS
  // =====================================================

  const activeJobs = useMemo(() => {
    return bookings.filter(
      (booking) =>
        belongsToWorker(booking) &&
        ACTIVE_STATUSES.includes(booking.status)
    );
  }, [bookings, workerId, workerName]);

  // =====================================================
  // COMPLETED JOBS
  // =====================================================

  const completedJobs = useMemo(() => {
    return bookings.filter(
      (booking) =>
        belongsToWorker(booking) &&
        COMPLETED_STATUSES.includes(booking.status)
    );
  }, [bookings, workerId, workerName]);

  // =====================================================
  // TOTAL EARNINGS INCLUDING TIPS
  // =====================================================

  const earnings = completedJobs.reduce(
    (total, booking) =>
      total +
      Number(booking.amount || 0) +
      Number(booking.tip || 0),
    0
  );

  // =====================================================
  // OPEN PAYMENT CONFIRMATION
  // Only SERVICE_STARTED bookings can be completed.
  // =====================================================

  const markCompleted = (booking) => {
    if (booking.status !== "SERVICE_STARTED") return;

    setPaymentBooking(booking);
  };

  // =====================================================
  // WORKER PAYMENT RECEIVED
  // Worker manually confirms that payment was received.
  // =====================================================

  const handlePaymentDone = async () => {
    if (!paymentBooking || paymentLoading) {
      return {
        success: false,
        message: "No booking selected for payment confirmation.",
      };
    }

    setPaymentLoading(true);

    try {
      if (typeof completeService !== "function") {
        const errorMessage =
          "The booking completion function is unavailable. Please check AppContext.";

        setActionMessage(errorMessage);

        return {
          success: false,
          message: errorMessage,
        };
      }

      const result = await completeService(paymentBooking.id);

      if (!result?.success) {
        const errorMessage =
          result?.message ||
          "Payment confirmation failed. Please try again.";

        setActionMessage(errorMessage);

        return {
          success: false,
          message: errorMessage,
        };
      }

      setPaymentBooking(null);

      setActionMessage(
        "Payment confirmed successfully. Your job has moved to Completed Jobs."
      );

      return {
        success: true,
        message: "Payment confirmed successfully.",
      };
    } catch (error) {
      console.error("HOMEGENIX: Payment confirmation failed:", error);

      const errorMessage =
        error?.message ||
        "Unable to complete the booking. Please try again.";

      setActionMessage(errorMessage);

      return {
        success: false,
        message: errorMessage,
      };
    } finally {
      setPaymentLoading(false);
    }
  };

  // =====================================================
  // ACCEPT REQUEST
  // =====================================================

  const acceptRequest = async (booking) => {
    if (!hasWorkerProfile) {
      setActionMessage("Please complete your worker profile first.");
      return;
    }

    if (!available) {
      setActionMessage(
        "Switch your availability on before accepting requests."
      );
      return;
    }

    if (!workerId) {
      setActionMessage("Worker ID is missing. Please update your profile.");
      return;
    }

    const latestBooking = bookings.find(
      (item) => String(item.id) === String(booking.id)
    );

    if (
      !latestBooking ||
      latestBooking.status !== "REQUESTED" ||
      String(latestBooking.workerId) !== String(workerId)
    ) {
      setActionMessage("This request is no longer available.");
      return;
    }

    try {
      const { error } = await supabase.rpc(
        "homegenix_accept_booking",
        {
          p_booking_id: booking.id,
        }
      );

      if (error) throw error;

      if (typeof acceptBooking === "function") {
        acceptBooking(booking.id, {
          id: workerId,
          name: workerName,
          profession,
        });
      } else if (typeof updateBooking === "function") {
        updateBooking(booking.id, {
          status: "ACCEPTED",
          workerId,
          worker: {
            id: workerId,
            name: workerName,
            profession,
          },
          acceptedAt: new Date().toISOString(),
        });
      }

      setActionMessage(
        "Booking accepted successfully. The customer will be notified."
      );
    } catch (error) {
      console.error("HOMEGENIX: Booking acceptance failed:", error);

      setActionMessage(
        error.message || "Unable to accept this booking. Please try again."
      );
    }
  };

  // =====================================================
  // REJECT REQUEST
  // =====================================================

  const rejectRequest = async (booking) => {
    if (!workerId) {
      setActionMessage("Worker ID is missing. Please update your profile.");
      return;
    }

    const latestBooking = bookings.find(
      (item) => String(item.id) === String(booking.id)
    );

    if (
      !latestBooking ||
      latestBooking.status !== "REQUESTED" ||
      String(latestBooking.workerId) !== String(workerId)
    ) {
      setActionMessage("This request is no longer available.");
      return;
    }

    try {
      const { error } = await supabase.rpc(
        "homegenix_reject_booking",
        {
          p_booking_id: booking.id,
        }
      );

      if (error) throw error;

      if (typeof updateBooking === "function") {
        updateBooking(booking.id, {
          status: "REJECTED",
        });
      }

      setActionMessage("You rejected this booking request.");
    } catch (error) {
      console.error("HOMEGENIX: Booking rejection failed:", error);

      setActionMessage(
        error.message || "Unable to reject this booking. Please try again."
      );
    }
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

  return (
    <div
      className={`dashboard-layout worker-dashboard ${
        sidebarOpen ? "worker-sidebar-open" : "worker-sidebar-closed"
      }`}
    >
      <style>{`
        .worker-dashboard {
          --worker-bg: #080f20;
          --worker-panel: rgba(19, 34, 57, 0.88);
          --worker-panel-light: rgba(29, 49, 77, 0.72);
          --worker-border: rgba(148, 183, 226, 0.14);
          --worker-text: #edf5ff;
          --worker-muted: #91a5c1;
          --worker-blue: #65b5ff;
          --worker-blue-dark: #287de0;

          min-height: 100vh;
          width: 100%;
          max-width: 100%;
          overflow-x: clip;
          box-sizing: border-box;

          background:
            radial-gradient(ellipse at 12% 0%, rgba(30, 108, 194, 0.16), transparent 36%),
            radial-gradient(ellipse at 95% 18%, rgba(75, 65, 170, 0.13), transparent 34%),
            var(--worker-bg);

          color: var(--worker-text);
        }

        .worker-dashboard *,
        .worker-dashboard *::before,
        .worker-dashboard *::after {
          box-sizing: border-box;
        }

        .worker-dashboard .dashboard-main {
          width: 100%;
          max-width: 1500px;
          min-width: 0;
          margin-left: auto;
          margin-right: auto;
          padding: 34px clamp(20px, 4vw, 64px) 70px;
          transition: width 0.3s ease, margin 0.3s ease, padding 0.3s ease;
        }

        .worker-dashboard.worker-sidebar-open .dashboard-main {
          width: calc(100% - 260px);
          max-width: none;
          margin-left: 260px;
          margin-right: 0;
        }

        .worker-dashboard.worker-sidebar-closed .dashboard-main {
          width: 100%;
          max-width: 1500px;
          margin-left: auto;
          margin-right: auto;
        }

        .worker-dashboard .welcome-section {
          position: relative;
          display: grid;
          grid-template-columns: minmax(260px, 0.9fr) minmax(0, 1.1fr);
          align-items: center;
          gap: 30px;
          padding: 22px;
          margin-bottom: 26px;
          border: 1px solid var(--worker-border);
          border-radius: 25px;
          overflow: hidden;

          background:
            radial-gradient(circle at 85% 15%, rgba(63, 151, 255, 0.2), transparent 35%),
            linear-gradient(120deg, rgba(21, 49, 82, 0.96), rgba(14, 25, 46, 0.96));

          box-shadow: 0 18px 55px rgba(0, 0, 0, 0.17);
        }

        .worker-dashboard .worker-welcome-video {
          position: relative;
          width: 100%;
          height: 220px;
          overflow: hidden;
          border-radius: 18px;
          background: #071426;
          border: 1px solid rgba(143, 190, 245, 0.2);
          box-shadow: 0 12px 35px rgba(0, 0, 0, 0.25);
        }

        .worker-dashboard .worker-welcome-video video {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          object-position: center;
        }

        .worker-dashboard .worker-welcome-content {
          position: relative;
          z-index: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          gap: 12px;
        }

        .worker-dashboard .worker-welcome-content .worker-info-line {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          margin-top: 5px;
        }

        .worker-dashboard .worker-info-chip {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 12px;
          border: 1px solid rgba(143, 190, 245, 0.17);
          border-radius: 10px;
          background: rgba(7, 22, 42, 0.48);
          color: #c9e4ff;
          font-size: 12px;
          font-weight: 700;
        }

        .worker-dashboard .eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #8fcaff;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
          margin-bottom: 5px;
        }

        .worker-dashboard .welcome-section h1 {
          margin: 0;
          font-size: clamp(27px, 3vw, 39px);
          line-height: 1.15;
          font-weight: 800;
          letter-spacing: -1.3px;
          color: #f5f9ff;
        }

        .worker-dashboard .welcome-section p {
          margin: 0;
          color: #aebfd5;
          font-size: 14px;
          line-height: 1.7;
        }

        .worker-dashboard .worker-profile-setup {
          position: relative;
          display: flex;
          align-items: center;
          gap: 25px;
          padding: 29px;
          margin-bottom: 27px;
          border: 1px solid rgba(104, 174, 255, 0.22);
          border-radius: 23px;

          background:
            radial-gradient(circle at 95% 50%, rgba(56, 133, 232, 0.16), transparent 35%),
            linear-gradient(115deg, rgba(20, 43, 73, 0.95), rgba(13, 26, 48, 0.95));

          overflow: hidden;
        }

        .worker-dashboard .worker-setup-icon {
          width: 66px;
          height: 66px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 19px;
          color: #9bd2ff;
          background: linear-gradient(145deg, rgba(66, 157, 255, 0.25), rgba(62, 106, 204, 0.12));
          border: 1px solid rgba(123, 190, 255, 0.2);
        }

        .worker-dashboard .worker-setup-content {
          position: relative;
          z-index: 1;
          flex: 1;
          min-width: 0;
        }

        .worker-dashboard .worker-setup-content h2 {
          margin: 0 0 8px;
          font-size: 23px;
          color: #f1f7ff;
          letter-spacing: -0.6px;
        }

        .worker-dashboard .worker-setup-content p {
          max-width: 760px;
          margin: 0 0 19px;
          color: #a9bad0;
          font-size: 13px;
          line-height: 1.75;
        }

        .worker-dashboard .worker-setup-decoration {
          flex-shrink: 0;
          color: rgba(117, 182, 255, 0.25);
          margin-right: 25px;
        }

        .worker-dashboard .primary-button {
          min-height: 44px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 12px 19px;
          border: 0;
          border-radius: 12px;
          background: linear-gradient(110deg, #a9ddff, #5da8ff);
          color: #07172c;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 8px 22px rgba(61, 148, 244, 0.18);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .worker-dashboard .primary-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 12px 28px rgba(61, 148, 244, 0.3);
        }

        .worker-dashboard .primary-button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .worker-dashboard .secondary-button {
          cursor: pointer;
        }

        .worker-dashboard .dashboard-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 39px;
        }

        .worker-dashboard .stat-card {
          position: relative;
          min-width: 0;
          min-height: 135px;
          padding: 21px 23px;
          border: 1px solid var(--worker-border);
          border-radius: 20px;
          background: linear-gradient(145deg, rgba(31, 54, 84, 0.85), rgba(15, 27, 47, 0.95));
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.12);
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 8px;
          transition: transform 0.22s ease, border-color 0.22s ease;
        }

        .worker-dashboard .stat-card:hover {
          transform: translateY(-4px);
          border-color: rgba(105, 183, 255, 0.38);
        }

        .worker-dashboard .worker-stat-icon {
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          margin-bottom: 3px;
          color: #8ccaff;
          background: rgba(70, 148, 235, 0.15);
          border: 1px solid rgba(110, 178, 255, 0.13);
        }

        .worker-dashboard .stat-card span {
          color: #a9bad0;
          font-size: 12px;
          font-weight: 600;
        }

        .worker-dashboard .stat-card strong {
          color: #f2f7ff;
          font-size: 25px;
          font-weight: 800;
          letter-spacing: -0.5px;
        }

        .worker-dashboard .dashboard-section {
          margin-bottom: 38px;
          min-width: 0;
        }

        .worker-dashboard .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 17px;
        }

        .worker-dashboard .section-heading h2 {
          margin: 0 0 7px;
          color: #f0f6ff;
          font-size: clamp(21px, 2.3vw, 27px);
          font-weight: 800;
          letter-spacing: -0.8px;
        }

        .worker-dashboard .section-heading p {
          margin: 0;
          color: var(--worker-muted);
          font-size: 13px;
          line-height: 1.6;
        }

        .worker-dashboard .bookings-list {
          display: grid;
          gap: 15px;
          min-width: 0;
        }

        .worker-dashboard .worker-request-card {
          min-width: 0;
          padding: 13px;
          border-radius: 19px;
          border: 1px solid var(--worker-border);
          background: rgba(18, 32, 54, 0.62);
          transition: border-color 0.2s ease, transform 0.2s ease;
        }

        .worker-dashboard .worker-request-card:hover {
          border-color: rgba(103, 177, 255, 0.32);
          transform: translateY(-2px);
        }

        .worker-dashboard .request-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          padding: 12px 5px 3px;
        }

        .worker-dashboard .request-actions .secondary-button {
          min-height: 44px;
          padding: 10px 20px;
          border: 1px solid rgba(150, 179, 215, 0.2);
          border-radius: 12px;
          background: rgba(40, 56, 78, 0.6);
          color: #d8e6f7;
          font-size: 13px;
          font-weight: 700;
          transition: 0.2s ease;
        }

        .worker-dashboard .request-actions .secondary-button:hover {
          border-color: rgba(151, 190, 237, 0.5);
          background: rgba(56, 77, 105, 0.8);
        }

        .worker-dashboard .empty-state {
          min-height: 150px;
          padding: 28px 22px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          text-align: center;
          gap: 9px;
          border: 1px dashed rgba(130, 167, 211, 0.23);
          border-radius: 19px;
          background: rgba(19, 34, 56, 0.55);
          color: #91bfe9;
        }

        .worker-dashboard .empty-state p {
          margin: 0;
          color: #dce9f8;
          font-size: 14px;
          font-weight: 700;
        }

        .worker-dashboard .empty-state span {
          color: #8fa3be;
          font-size: 12px;
        }

        .worker-dashboard .worker-action-message {
          min-height: auto;
          flex-direction: row;
          justify-content: space-between;
          text-align: left;
          margin-bottom: 20px;
          padding: 13px 17px;
          border: 1px solid rgba(98, 177, 255, 0.25);
          background: rgba(29, 74, 117, 0.24);
          color: #c6e5ff;
        }

        .worker-dashboard .worker-action-message button {
          border: 0;
          background: transparent;
          color: #c6e5ff;
          font-size: 22px;
          cursor: pointer;
        }

        .worker-dashboard .profile-shortcut {
          width: 100%;
          min-height: 68px;
          padding: 17px 20px;
          display: flex;
          align-items: center;
          gap: 14px;
          border: 1px solid var(--worker-border);
          border-radius: 17px;
          background: linear-gradient(110deg, rgba(28, 49, 78, 0.86), rgba(16, 29, 50, 0.9));
          color: #b5d8ff;
          text-align: left;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .worker-dashboard .profile-shortcut span {
          flex: 1;
          color: #dce9f8;
          font-size: 13px;
          font-weight: 650;
        }

        .worker-dashboard .profile-shortcut:hover {
          transform: translateY(-2px);
          border-color: rgba(105, 183, 255, 0.4);
          background: rgba(36, 66, 103, 0.9);
        }

        @media (max-width: 1050px) {
          .worker-dashboard.worker-sidebar-open .dashboard-main {
            width: calc(100% - 250px);
            margin-left: 250px;
            padding-left: 23px;
            padding-right: 23px;
          }

          .worker-dashboard .welcome-section {
            gap: 20px;
          }

          .worker-dashboard .worker-welcome-video {
            height: 200px;
          }
        }

        @media (max-width: 760px) {
          .worker-dashboard .dashboard-main,
          .worker-dashboard.worker-sidebar-open .dashboard-main,
          .worker-dashboard.worker-sidebar-closed .dashboard-main {
            width: 100%;
            max-width: 100%;
            margin: 0;
            padding: 22px 16px 55px;
          }

          .worker-dashboard .welcome-section {
            grid-template-columns: minmax(0, 1fr);
            align-items: stretch;
            gap: 20px;
            padding: 17px;
          }

          .worker-dashboard .worker-welcome-video {
            width: 100%;
            height: 210px;
          }

          .worker-dashboard .worker-welcome-content {
            align-items: flex-start;
          }

          .worker-dashboard .worker-welcome-content .worker-info-line {
            width: 100%;
          }

          .worker-dashboard .worker-profile-setup {
            align-items: flex-start;
            padding: 22px 18px;
            gap: 15px;
          }

          .worker-dashboard .worker-setup-icon {
            width: 48px;
            height: 48px;
            border-radius: 14px;
          }

          .worker-dashboard .worker-setup-icon svg {
            width: 25px;
          }

          .worker-dashboard .worker-setup-decoration {
            display: none;
          }

          .worker-dashboard .worker-setup-content h2 {
            font-size: 19px;
          }

          .worker-dashboard .dashboard-stats {
            grid-template-columns: 1fr;
            gap: 12px;
            margin-bottom: 30px;
          }

          .worker-dashboard .stat-card {
            min-height: 110px;
          }

          .worker-dashboard .request-actions {
            flex-direction: column;
          }

          .worker-dashboard .request-actions button {
            width: 100%;
          }
        }

        @media (max-width: 420px) {
          .worker-dashboard .worker-welcome-video {
            height: 180px;
          }

          .worker-dashboard .welcome-section h1 {
            font-size: 27px;
          }

          .worker-dashboard .worker-info-chip {
            font-size: 11px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .worker-dashboard *,
          .worker-dashboard *::before,
          .worker-dashboard *::after {
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>

      <Navbar
        user={user}
        mode="worker"
        sidebarOpen={sidebarOpen}
        onProfileClick={() => navigate("/worker/profile")}
        onNotificationClick={() => setShowNotifications(true)}
        onMenuClick={() => setSidebarOpen((previous) => !previous)}
        onSwitchMode={switchMode}
        onLogout={handleLogout}
      />

      <Sidebar
        mode="worker"
        activePage="dashboard"
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={(page) => {
          setSidebarOpen(false);

          if (page === "dashboard") {
            navigate("/worker");
          } else if (page === "profile") {
            navigate("/worker/profile");
          } else if (page === "jobs") {
            navigate("/worker/jobs");
          } else if (page === "earnings") {
            navigate("/worker/earnings");
          }
        }}
      />

      <main className="dashboard-main">
        <section className="welcome-section worker-welcome">
          <div className="worker-welcome-video">
            <video
              src="/videos/worker.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
            />
          </div>

          <div className="worker-welcome-content">
            <span className="eyebrow">
              <Sparkles size={14} />
              WORKER WORKSPACE
            </span>

            <h1>Welcome, {workerName}!</h1>

            <p>
              {hasWorkerProfile
                ? `Welcome to your professional workspace. Manage your ${profession} service requests, track your jobs and grow your business with HOMEGENIX.`
                : "Your professional workspace is ready. Complete your worker profile to start receiving service requests from customers."}
            </p>

            <div className="worker-info-line">
              {hasWorkerProfile && (
                <span className="worker-info-chip">
                  <BriefcaseBusiness size={14} />
                  {profession}
                </span>
              )}

              <span className="worker-info-chip">
                <ShieldCheck size={14} />
                {hasWorkerProfile ? "Profile Active" : "Profile Incomplete"}
              </span>
            </div>
          </div>
        </section>

        {actionMessage && (
          <div className="empty-state worker-action-message">
            <span>{actionMessage}</span>

            <button
              type="button"
              onClick={() => setActionMessage("")}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        {!hasWorkerProfile && (
          <section className="worker-profile-setup">
            <div className="worker-setup-icon">
              <UserRound size={32} />
            </div>

            <div className="worker-setup-content">
              <span className="eyebrow">
                YOUR PROFESSIONAL JOURNEY STARTS HERE
              </span>

              <h2>Set up your worker profile</h2>

              <p>
                Add your profession, contact details and other
                information. Customers can then find you when they
                request services matching your profession.
              </p>

              <button
                type="button"
                className="primary-button"
                onClick={() => navigate("/worker/profile")}
              >
                Complete Worker Profile
                <ArrowRight size={18} />
              </button>
            </div>

            <div className="worker-setup-decoration">
              <ShieldCheck size={76} />
            </div>
          </section>
        )}

        <section className="dashboard-stats">
          <div className="stat-card">
            <div className="worker-stat-icon">
              <Wallet size={22} />
            </div>

            <span>Total Earnings</span>
            <strong>₹{earnings.toLocaleString("en-IN")}</strong>
          </div>

          <div className="stat-card">
            <div className="worker-stat-icon">
              <BriefcaseBusiness size={22} />
            </div>

            <span>Active Jobs</span>
            <strong>{activeJobs.length}</strong>
          </div>

          <div className="stat-card">
            <div className="worker-stat-icon">
              <CheckCircle size={22} />
            </div>

            <span>Completed Jobs</span>
            <strong>{completedJobs.length}</strong>
          </div>
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h2>Incoming Requests</h2>
              <p>Review booking requests sent directly to your account.</p>
            </div>
          </div>

          {!hasWorkerProfile ? (
            <div className="empty-state">
              <UserRound size={25} />
              <p>Complete your worker profile to receive requests.</p>
              <span>
                Your matching service requests will appear here.
              </span>
            </div>
          ) : incomingRequests.length === 0 ? (
            <div className="empty-state">
              <Clock size={25} />
              <p>No new matching requests at the moment.</p>
              <span>Stay available to receive service requests.</span>
            </div>
          ) : (
            <div className="bookings-list">
              {incomingRequests.map((booking) => (
                <div
                  className="worker-request-card"
                  key={booking.id}
                >
                  <BookingCard booking={booking} />

                  <div className="request-actions">
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => acceptRequest(booking)}
                      disabled={!available}
                    >
                      Accept Request
                    </button>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => rejectRequest(booking)}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ACTIVE JOBS */}
        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h2>Active Jobs</h2>
              <p>Manage your accepted bookings.</p>
            </div>
          </div>

          {activeJobs.length === 0 ? (
            <div className="empty-state">
              <BriefcaseBusiness size={25} />
              <p>You currently have no active jobs.</p>
              <span>
                Accepted customer bookings will appear here.
              </span>
            </div>
          ) : (
            <div className="bookings-list">
              {activeJobs.map((booking) => (
                <div
                  className="worker-request-card"
                  key={booking.id}
                >
                  <BookingCard booking={booking} />

                  {booking.status === "SERVICE_STARTED" && (
                    <div className="request-actions">
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => markCompleted(booking)}
                        disabled={paymentLoading}
                      >
                        <CheckCircle size={17} />
                        Work Completed
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h2>Completed Jobs</h2>
              <p>Your successfully completed service bookings.</p>
            </div>
          </div>

          {completedJobs.length === 0 ? (
            <div className="empty-state">
              <CheckCircle size={25} />
              <p>No completed jobs yet.</p>
              <span>Your completed work will be listed here.</span>
            </div>
          ) : (
            <div className="bookings-list">
              {completedJobs.map((booking) => (
  <BookingCard
    key={booking.id}
    booking={booking}
    showRatingAction={false}
  />
))}
            </div>
          )}
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h2>Worker Account</h2>
              <p>Manage your professional information.</p>
            </div>
          </div>

          <button
            type="button"
            className="profile-shortcut"
            onClick={() => navigate("/worker/profile")}
          >
            <UserRound size={22} />
            <span>View or update your worker profile</span>
            <Settings size={18} />
          </button>
        </section>
      </main>

      {showNotifications && (
        <WorkerNotifications
          onClose={() => setShowNotifications(false)}
        />
      )}

      {/* PAYMENT CONFIRMATION MODAL */}
      <AnimatePresence>
        {paymentBooking && (
          <QRCodeModal
            booking={paymentBooking}
            workerName={workerName}
            qrImage={workerProfile.qrImage || ""}
            amount={Number(paymentBooking.amount || 0)}
            onPaymentDone={handlePaymentDone}
            onClose={() => {
              if (!paymentLoading) {
                setPaymentBooking(null);
              }
            }}
          />
        )}
      </AnimatePresence>

      <Chatbot />
    </div>
  );
}
