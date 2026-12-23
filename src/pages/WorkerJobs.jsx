
import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";

import {
  ArrowLeft,
  MapPin,
  Clock,
  CheckCircle,
  BriefcaseBusiness,
  Wallet,
  Sparkles,
  UserRound,
  RefreshCw,
  ArrowRight,
  Zap,
  ShieldCheck,
  CalendarDays,
  Activity,
  Wrench,
  X,
  Bell,
  Award,
  Navigation,
  Radio,
  Gauge,
  Headset,
} from "lucide-react";

import { useApp } from "../context/useApp";
import BookingCard from "../components/BookingCard";
import WorkerSupportModal from "../components/WorkerSupportModal";
import QRCodeModal from "../components/QRCodeModal";

const ACTIVE_STATUSES = [
  "ACCEPTED",
  "ARRIVED",
  "AUTHORIZATION_REQUESTED",
  "VERIFIED",
  "SERVICE_STARTED",
];

const COMPLETED_STATUSES = ["COMPLETED", "CLOSED"];

const tabs = [
  { id: "requests", label: "Incoming Requests", icon: Bell },
  { id: "active", label: "Active Jobs", icon: Activity },
  { id: "completed", label: "Completed", icon: CheckCircle },
];

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const getStatusLabel = (status) =>
  String(status || "").replaceAll("_", " ");

const getStatusStep = (status) => {
  const steps = [
    "ACCEPTED",
    "ARRIVED",
    "AUTHORIZATION_REQUESTED",
    "VERIFIED",
    "SERVICE_STARTED",
    "COMPLETED",
  ];

  return Math.max(0, steps.indexOf(status));
};

export default function WorkerJobs() {
  const navigate = useNavigate();

  const {
    user,
    bookings,
    acceptBooking,
    updateBooking,
    addNotification,
    completeService,
  } = useApp();

  const [activeTab, setActiveTab] = useState("requests");
  const [message, setMessage] = useState("");
  const [showWorkerSupport, setShowWorkerSupport] = useState(false);

  // Payment modal state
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

  // Supabase bookings store the authenticated user's UUID in worker_id.
  // Always prefer the worker profile's linked authentication ID.
  const workerId =
    workerProfile.userId ||
    user?.id ||
    user?.username ||
    user?.email;

  // This is the separate UUID of the worker_profiles row.
  const workerProfileId =
    workerProfile.id ||
    workerProfile.workerProfileId;

  const available = workerProfile.available !== false;

  // Match bookings using either the authentication ID or profile ID.
  const belongsToWorker = useCallback(
    (booking) => {
      const matchesWorkerAuthId =
        Boolean(booking.workerId && workerId) &&
        String(booking.workerId) === String(workerId);

      const matchesWorkerProfileId =
        Boolean(booking.workerProfileId && workerProfileId) &&
        String(booking.workerProfileId) === String(workerProfileId);

      if (booking.workerId || booking.workerProfileId) {
        return matchesWorkerAuthId || matchesWorkerProfileId;
      }

      // Fallback for older bookings without stored worker IDs.
      return (
        typeof booking.worker === "string"
          ? booking.worker === workerName
          : booking.worker?.name === workerName
      );
    },
    [workerId, workerProfileId, workerName]
  );

  const incoming = useMemo(() => {
    if (!hasWorkerProfile || !workerId) return [];

    return bookings.filter((booking) => {
      const hasAssignedWorker =
        Boolean(booking.workerId || booking.workerProfileId);

      const assignedToAnotherWorker =
        hasAssignedWorker && !belongsToWorker(booking);

      const rejectedByThisWorker =
        booking.lastRejectedBy === workerId ||
        booking.lastRejectedBy === workerName;

      const matchesProfession =
        String(booking.service || "")
          .trim()
          .toLowerCase() === profession.toLowerCase();

      return (
        booking.status === "REQUESTED" &&
        matchesProfession &&
        !assignedToAnotherWorker &&
        !rejectedByThisWorker
      );
    });
  }, [
    bookings,
    profession,
    workerId,
    workerName,
    hasWorkerProfile,
    belongsToWorker,
  ]);

  const myJobs = useMemo(() => {
    if (!hasWorkerProfile) return [];

    return bookings.filter(belongsToWorker);
  }, [bookings, hasWorkerProfile, belongsToWorker]);

  const activeJobs = myJobs.filter((booking) =>
    ACTIVE_STATUSES.includes(booking.status)
  );

  const completedJobs = myJobs.filter((booking) =>
    COMPLETED_STATUSES.includes(booking.status)
  );

  const totalEarnings = completedJobs.reduce(
    (total, booking) =>
      total +
      Number(booking.amount || 0) +
      Number(booking.tip || 0),
    0
  );

  const showMessage = (text) => setMessage(text);

  const acceptJob = (booking) => {
    if (!hasWorkerProfile) {
      showMessage("Please complete your worker profile first.");
      return;
    }

    if (!available) {
      showMessage(
        "You are unavailable. Switch your availability on from your dashboard."
      );
      return;
    }

    if (!workerId) {
      showMessage("Worker ID is missing. Update your profile.");
      return;
    }

    const latestBooking = bookings.find(
      (item) => item.id === booking.id
    );

    if (
      !latestBooking ||
      latestBooking.status !== "REQUESTED" ||
      latestBooking.workerId
    ) {
      showMessage(
        "This request is no longer available. Another professional may have accepted it."
      );
      return;
    }

    acceptBooking(booking.id, {
      id: workerId,
      name: workerName,
      profession,
    });

    showMessage(
      "Job acceptance submitted. Check your Active Jobs section."
    );
  };

  const rejectJob = (booking) => {
    const latestBooking = bookings.find(
      (item) => item.id === booking.id
    );

    if (
      !latestBooking ||
      latestBooking.status !== "REQUESTED" ||
      latestBooking.workerId
    ) {
      showMessage("This request is no longer available.");
      return;
    }

    updateBooking(booking.id, {
      lastRejectedBy: workerId || workerName,
    });

    showMessage("You rejected this customer request.");
  };

  const markArrived = (booking) => {
    if (booking.status !== "ACCEPTED") return;

    updateBooking(booking.id, {
      status: "ARRIVED",
      arrivedAt: new Date().toISOString(),
    });

    addNotification(
      "Worker has arrived",
      `${workerName} has arrived for your ${booking.service} booking.`,
      "user"
    );

    showMessage("Arrival marked successfully.");
  };

  const requestAuthorization = (booking) => {
    if (booking.status !== "ARRIVED") return;

    updateBooking(booking.id, {
      status: "AUTHORIZATION_REQUESTED",
      authorizationRequestedAt: new Date().toISOString(),
    });

    addNotification(
      "Work authorization requested",
      `${workerName} is requesting permission to start your service.`,
      "user"
    );

    showMessage(
      "Authorization request submitted. Waiting for customer approval."
    );
  };

  const startService = (booking) => {
    if (booking.status !== "VERIFIED") return;

    updateBooking(booking.id, {
      status: "SERVICE_STARTED",
      startedAt: new Date().toISOString(),
    });

    addNotification(
      "Service started",
      `${workerName} has started your ${booking.service} service.`,
      "user"
    );

    showMessage("Service started successfully.");
  };

  // Open the QR payment modal.
  // Do not complete the booking at this stage.
  const markCompleted = (booking) => {
  if (
    booking.status !== "SERVICE_STARTED" &&
    booking.status !== "IN_PROGRESS"
  ) {
    return;
  }

  setPaymentBooking(booking);
};

  // Complete the booking only after the worker confirms payment.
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

      showMessage(errorMessage);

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

      showMessage(errorMessage);

      return {
        success: false,
        message: errorMessage,
      };
    }

    setPaymentBooking(null);

    showMessage(
      "Payment confirmed successfully. Your job has moved to Completed Jobs."
    );

    return {
      success: true,
      message: "Payment confirmed successfully.",
    };
  } catch (error) {
    console.error("Payment confirmation error:", error);

    const errorMessage =
      error?.message ||
      "Unable to complete the booking. Please try again.";

    showMessage(errorMessage);

    return {
      success: false,
      message: errorMessage,
    };
  } finally {
    setPaymentLoading(false);
  }
};

  const renderActiveActions = (booking) => {
    switch (booking.status) {
      case "ACCEPTED":
        return (
          <button
            type="button"
            className="jobs-action-button"
            onClick={() => markArrived(booking)}
          >
            <Navigation size={17} />
            Mark Arrived
            <ArrowRight size={16} />
          </button>
        );

      case "ARRIVED":
        return (
          <button
            type="button"
            className="jobs-action-button"
            onClick={() => requestAuthorization(booking)}
          >
            <ShieldCheck size={17} />
            Request Start Authorization
            <ArrowRight size={16} />
          </button>
        );

      case "AUTHORIZATION_REQUESTED":
        return (
          <div className="jobs-waiting-message">
            <Clock size={17} />
            Waiting for customer authorization
          </div>
        );

      case "VERIFIED":
        return (
          <button
            type="button"
            className="jobs-action-button"
            onClick={() => startService(booking)}
          >
            <Zap size={17} />
            Start Service
            <ArrowRight size={16} />
          </button>
        );

      case "SERVICE_STARTED":
        return (
          <button
            type="button"
            className="jobs-action-button jobs-complete-button"
            onClick={() => markCompleted(booking)}
            disabled={paymentLoading}
          >
            <CheckCircle size={17} />
            Mark Work Completed
            <ArrowRight size={16} />
          </button>
        );

      default:
        return null;
    }
  };

  const currentCount =
    activeTab === "requests"
      ? incoming.length
      : activeTab === "active"
        ? activeJobs.length
        : completedJobs.length;

  const currentDescription = {
    requests:
      "Review new opportunities and choose the jobs you want to accept.",
    active:
      "Keep track of every accepted job until the service is completed.",
    completed:
      "Your finished work and completed booking history.",
  };

  const currentIcon = {
    requests: Bell,
    active: Activity,
    completed: CheckCircle,
  };

  const CurrentIcon = currentIcon[activeTab];

  const refreshJobs = () => {
    setMessage("Your latest job information is displayed.");
  };

  return (
    <div className="standalone-page worker-jobs-page">
      <style>{`
        .worker-jobs-page {
          --jobs-border: rgba(133, 179, 232, 0.14);
          --jobs-text: #f1f7ff;
          --jobs-muted: #8fa6c3;
          min-height: 100vh;
          padding: 30px clamp(16px, 4vw, 55px) 70px;
          overflow: hidden;
          background:
            radial-gradient(ellipse at 5% 0%, rgba(37,116,212,.19), transparent 34%),
            radial-gradient(ellipse at 95% 15%, rgba(113,78,213,.12), transparent 34%),
            #080f20;
          color: var(--jobs-text);
        }

        .worker-jobs-page *,
        .worker-jobs-page *::before,
        .worker-jobs-page *::after {
          box-sizing: border-box;
        }

        .jobs-shell {
          width: 100%;
          max-width: 1450px;
          margin: 0 auto;
        }

        .jobs-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 28px;
        }

        .jobs-topbar-right {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 13px;
          flex-wrap: wrap;
        }

        .worker-jobs-support-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 39px;
          padding: 10px 15px;
          border: 1px solid rgba(105,184,255,.28);
          border-radius: 11px;
          background: linear-gradient(
            120deg,
            rgba(47,112,180,.25),
            rgba(57,91,160,.2)
          );
          color: #b9e0ff;
          font-size: 11px;
          font-weight: 850;
          cursor: pointer;
          transition: .25s ease;
        }

        .worker-jobs-support-button:hover {
          transform: translateY(-2px);
          border-color: rgba(117,197,255,.65);
          background: rgba(57,130,201,.35);
          box-shadow: 0 7px 22px rgba(65,148,225,.18);
        }

        .worker-jobs-support-button svg {
          color: #8bd0ff;
        }

        .worker-jobs-page .back-button {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 11px 16px;
          border: 1px solid var(--jobs-border);
          border-radius: 12px;
          background: rgba(19,37,62,.8);
          color: #d9eaff;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
          transition: .2s ease;
        }

        .worker-jobs-page .back-button:hover {
          background: rgba(54,103,160,.35);
          border-color: rgba(106,184,255,.4);
        }

        .jobs-live-indicator {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 9px 13px;
          border: 1px solid rgba(85,221,186,.2);
          border-radius: 30px;
          background: rgba(36,160,126,.09);
          color: #80e5c8;
          font-size: 10px;
          font-weight: 850;
          letter-spacing: 1px;
        }

        .jobs-live-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #54e4b5;
          box-shadow: 0 0 12px rgba(84,228,181,.8);
          animation: jobsPulse 1.7s infinite;
        }

        @keyframes jobsPulse {
          0%,100% { opacity: 1; transform: scale(1); }
          50% { opacity: .45; transform: scale(.75); }
        }

        /* HERO */
        .jobs-hero {
          position: relative;
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, .95fr);
          align-items: stretch;
          gap: 25px;
          min-height: 330px;
          padding: 13px;
          margin-bottom: 23px;
          overflow: hidden;
          border: 1px solid rgba(113,185,255,.24);
          border-radius: 27px;
          background:
            radial-gradient(circle at 78% 25%, rgba(76,156,245,.25), transparent 31%),
            radial-gradient(circle at 100% 100%, rgba(130,100,231,.19), transparent 34%),
            linear-gradient(115deg,#17365d,#10223e 57%,#182448);
          box-shadow: 0 22px 65px rgba(0,0,0,.22);
        }

        .jobs-hero-content {
          position: relative;
          z-index: 2;
          min-width: 0;
          align-self: center;
          padding: 28px 25px 28px 32px;
        }

        .jobs-hero-kicker {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 15px;
          color: #a5d8ff;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 2.4px;
        }

        .jobs-hero h1 {
          margin: 0;
          color: #f6faff;
          font-size: clamp(34px,4.2vw,58px);
          font-weight: 900;
          line-height: 1.06;
          letter-spacing: -2px;
        }

        .jobs-hero h1 span {
          display: block;
          color: #80c8ff;
          text-shadow: 0 0 30px rgba(91,176,255,.2);
        }

        .jobs-hero-description {
          max-width: 600px;
          margin: 15px 0 0;
          color: #b2c7e1;
          font-size: 13px;
          line-height: 1.8;
        }

        .jobs-hero-footer {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 23px;
        }

        .jobs-hero-chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 9px 12px;
          border: 1px solid rgba(161,207,255,.17);
          border-radius: 10px;
          background: rgba(5,19,38,.35);
          color: #d4e9ff;
          font-size: 10px;
          font-weight: 750;
        }

        .jobs-hero-chip svg {
          color: #86d3ff;
        }

        /* VIDEO PANEL */
        .jobs-hero-video-frame {
          position: relative;
          z-index: 2;
          width: 100%;
          min-width: 0;
          min-height: 300px;
          height: 100%;
          justify-self: stretch;
          align-self: stretch;
          overflow: hidden;
          border: 1px solid rgba(166,211,255,.28);
          border-radius: 19px;
          background: #0b1c34;
          box-shadow:
            0 15px 35px rgba(0,0,0,.2),
            0 0 25px rgba(83,164,255,.1);
        }

        .jobs-hero-video-frame video {
          display: block;
          width: 100%;
          height: 100%;
          min-height: 300px;
          object-fit: cover;
          object-position: center;
          border-radius: inherit;
          background: #0b1c34;
        }

        /* PROFILE ALERT */
        .worker-jobs-profile-alert {
          display: flex;
          align-items: center;
          gap: 17px;
          padding: 21px;
          margin-bottom: 22px;
          border: 1px solid rgba(109,180,255,.22);
          border-radius: 18px;
          background: linear-gradient(105deg,rgba(32,69,111,.54),rgba(15,31,53,.88));
        }

        .worker-jobs-alert-icon {
          width: 47px;
          height: 47px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(132,194,255,.2);
          border-radius: 14px;
          background: rgba(75,148,220,.16);
          color: #a2d5ff;
        }

        .worker-jobs-profile-alert > div:nth-child(2) {
          flex: 1;
          min-width: 0;
        }

        .worker-jobs-profile-alert h3 {
          margin: 0 0 6px;
          color: #edf6ff;
          font-size: 15px;
        }

        .worker-jobs-profile-alert p {
          margin: 0;
          color: #9cb2cd;
          font-size: 11px;
          line-height: 1.7;
        }

        .worker-jobs-page .primary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 12px 17px;
          border: none;
          border-radius: 11px;
          background: linear-gradient(110deg,#b2e2ff,#68b3ff);
          color: #07182d;
          font-size: 11px;
          font-weight: 900;
          cursor: pointer;
          white-space: nowrap;
          transition: .2s ease;
        }

        .worker-jobs-page .primary-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 22px rgba(80,163,255,.22);
        }

        /* STATS */
        .worker-jobs-summary {
          display: grid;
          grid-template-columns: repeat(4,minmax(0,1fr));
          gap: 14px;
          margin-bottom: 25px;
        }

        .worker-jobs-summary-card {
          position: relative;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 20px 17px;
          overflow: hidden;
          border: 1px solid var(--jobs-border);
          border-radius: 18px;
          background: linear-gradient(145deg,rgba(26,48,77,.92),rgba(13,27,48,.95));
          transition: .25s ease;
        }

        .worker-jobs-summary-card:hover {
          transform: translateY(-5px);
          border-color: rgba(106,184,255,.38);
          box-shadow: 0 14px 32px rgba(0,0,0,.16);
        }

        .worker-jobs-summary-card::after {
          content: "";
          position: absolute;
          width: 80px;
          height: 80px;
          top: -35px;
          right: -30px;
          border-radius: 50%;
          background: rgba(83,157,238,.08);
        }

        .worker-jobs-summary-icon {
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(120,185,255,.19);
          border-radius: 13px;
          background: rgba(77,143,221,.15);
          color: #94ceff;
        }

        .worker-jobs-summary-card:nth-child(2) .worker-jobs-summary-icon {
          color: #b3a7ff;
          background: rgba(137,117,229,.14);
        }

        .worker-jobs-summary-card:nth-child(3) .worker-jobs-summary-icon {
          color: #6ce0c2;
          background: rgba(52,179,144,.13);
        }

        .worker-jobs-summary-card > div:last-child {
          min-width: 0;
        }

        .worker-jobs-summary-card span {
          display: block;
          margin-bottom: 7px;
          color: #94abc6;
          font-size: 10px;
          font-weight: 700;
        }

        .worker-jobs-summary-card strong {
          display: block;
          color: #f3f8ff;
          font-size: clamp(21px,2vw,27px);
          font-weight: 900;
          letter-spacing: -.8px;
          overflow-wrap: anywhere;
        }

        /* FEEDBACK */
        .worker-jobs-feedback {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 13px 16px;
          margin-bottom: 19px;
          border: 1px solid rgba(104,181,255,.24);
          border-radius: 12px;
          background: rgba(45,102,161,.19);
          color: #c8e5ff;
          font-size: 12px;
        }

        .worker-jobs-feedback button {
          border: 0;
          background: transparent;
          color: #c8e5ff;
          font-size: 21px;
          cursor: pointer;
        }

        /* JOB CONSOLE */
        .worker-jobs-container {
          border: 1px solid var(--jobs-border);
          border-radius: 23px;
          background: linear-gradient(145deg,rgba(17,33,56,.94),rgba(11,23,42,.98));
          box-shadow: 0 20px 55px rgba(0,0,0,.16);
          overflow: hidden;
        }

        .worker-jobs-tab-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: 25px 26px 22px;
        }

        .worker-jobs-tab-header h2 {
          margin: 0 0 7px;
          color: #f0f6ff;
          font-size: 21px;
          font-weight: 850;
        }

        .worker-jobs-tab-header p {
          margin: 0;
          color: #8fa6c1;
          font-size: 11px;
          line-height: 1.6;
        }

        .worker-jobs-refresh {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 13px;
          border: 1px solid rgba(131,178,229,.16);
          border-radius: 10px;
          background: rgba(34,59,90,.56);
          color: #b9d8f7;
          font-size: 11px;
          font-weight: 750;
          cursor: pointer;
          transition: .2s ease;
        }

        .worker-jobs-refresh:hover {
          border-color: rgba(109,184,255,.4);
          background: rgba(53,104,159,.32);
        }

        .worker-jobs-refresh svg {
          transition: transform .3s ease;
        }

        .worker-jobs-refresh:hover svg {
          transform: rotate(90deg);
        }

        /* TABS */
        .worker-jobs-tabs {
          display: flex;
          gap: 7px;
          padding: 0 25px;
          border-bottom: 1px solid rgba(132,174,220,.12);
        }

        .worker-jobs-tab {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 15px;
          border: 0;
          background: transparent;
          color: #8fa5bf;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: .2s ease;
        }

        .worker-jobs-tab:hover {
          color: #d4eaff;
        }

        .worker-jobs-tab.active {
          color: #a8d8ff;
        }

        .worker-jobs-tab.active::after {
          content: "";
          position: absolute;
          left: 12px;
          right: 12px;
          bottom: -1px;
          height: 3px;
          border-radius: 5px 5px 0 0;
          background: linear-gradient(90deg,#5c9eff,#6be0dc);
          box-shadow: 0 0 13px rgba(89,175,255,.45);
        }

        .worker-jobs-tab span {
          min-width: 22px;
          height: 22px;
          display: inline-grid;
          place-items: center;
          padding: 0 6px;
          border: 1px solid rgba(130,177,228,.15);
          border-radius: 7px;
          background: rgba(69,113,165,.16);
          color: #b9d9fa;
          font-size: 10px;
        }

        .worker-jobs-tab.active span {
          border-color: rgba(112,190,255,.25);
          background: rgba(77,153,226,.25);
          color: #d4edff;
        }

        .worker-jobs-content {
          min-height: 340px;
          padding: 24px;
        }

        .jobs-content-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 19px;
        }

        .jobs-content-heading > div:first-child {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .jobs-content-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(112,182,250,.2);
          border-radius: 12px;
          background: rgba(69,137,211,.14);
          color: #9bd3ff;
        }

        .jobs-content-heading h3 {
          margin: 0 0 5px;
          color: #e9f3ff;
          font-size: 14px;
        }

        .jobs-content-heading p {
          margin: 0;
          color: #8098b4;
          font-size: 10px;
        }

        .jobs-count-label {
          color: #8eabc9;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        /* EMPTY STATE */
        .jobs-empty-state {
          position: relative;
          min-height: 310px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 35px 20px;
          overflow: hidden;
          border: 1px dashed rgba(117,168,222,.22);
          border-radius: 19px;
          background:
            radial-gradient(circle at 50% 20%,rgba(70,145,225,.12),transparent 45%),
            rgba(7,19,36,.36);
          text-align: center;
        }

        .jobs-empty-visual {
          position: relative;
          width: 92px;
          height: 92px;
          display: grid;
          place-items: center;
          margin-bottom: 19px;
          border: 1px solid rgba(111,184,255,.2);
          border-radius: 27px;
          background: linear-gradient(145deg,rgba(73,142,219,.2),rgba(64,94,174,.12));
          color: #a1d7ff;
          box-shadow: 0 0 40px rgba(78,157,243,.12);
        }

        .jobs-empty-visual::before,
        .jobs-empty-visual::after {
          content: "";
          position: absolute;
          inset: -10px;
          border: 1px solid rgba(109,176,242,.12);
          border-radius: 32px;
          animation: jobsEmptyFloat 4s ease-in-out infinite;
        }

        .jobs-empty-visual::after {
          inset: -20px;
          border-color: rgba(109,176,242,.07);
          animation-delay: .5s;
        }

        @keyframes jobsEmptyFloat {
          0%,100% { transform: scale(.98); opacity: .6; }
          50% { transform: scale(1.04); opacity: 1; }
        }

        .jobs-empty-state h3 {
          margin: 0 0 9px;
          color: #edf6ff;
          font-size: 19px;
          font-weight: 850;
        }

        .jobs-empty-state p {
          max-width: 420px;
          margin: 0;
          color: #879eb9;
          font-size: 11px;
          line-height: 1.8;
        }

        .jobs-empty-action {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-top: 19px;
          padding: 10px 14px;
          border: 1px solid rgba(107,183,255,.23);
          border-radius: 10px;
          background: rgba(61,128,197,.14);
          color: #b7ddff;
          font-size: 10px;
          font-weight: 800;
          cursor: pointer;
          transition: .2s ease;
        }

        .jobs-empty-action:hover {
          background: rgba(67,145,220,.27);
          transform: translateY(-2px);
        }

        /* BOOKING CARDS */
        .bookings-list {
          display: grid;
          gap: 17px;
        }

        .worker-request-card {
          position: relative;
          padding: 19px;
          border: 1px solid rgba(133,177,224,.15);
          border-radius: 17px;
          background: linear-gradient(130deg,rgba(25,47,76,.82),rgba(14,29,50,.88));
          transition: .25s ease;
        }

        .worker-request-card:hover {
          border-color: rgba(104,181,255,.34);
          box-shadow: 0 12px 30px rgba(0,0,0,.13);
          transform: translateY(-2px);
        }

        .worker-request-card .booking-card {
          width: 100%;
        }

        .history-details {
          display: flex;
          flex-wrap: wrap;
          gap: 12px 20px;
          padding: 13px 0;
          margin-top: 10px;
          border-top: 1px solid rgba(137,177,220,.1);
        }

        .history-details span {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #9eb5ce;
          font-size: 11px;
        }

        .history-details svg {
          color: #84c7ff;
        }

        .request-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 12px;
          padding-top: 14px;
          border-top: 1px solid rgba(137,177,220,.1);
        }

        .jobs-action-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 43px;
          padding: 11px 16px;
          border: none;
          border-radius: 11px;
          background: linear-gradient(110deg,#b4e3ff,#66b5ff);
          color: #07182d;
          font-size: 11px;
          font-weight: 900;
          cursor: pointer;
          transition: .2s ease;
        }

        .jobs-action-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 22px rgba(83,165,255,.2);
        }

        .jobs-action-button:disabled {
          opacity: .5;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }

        .jobs-complete-button {
          background: linear-gradient(110deg,#9cf1d9,#51d7b1);
          color: #05251e;
        }

        .worker-jobs-page .danger-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 43px;
          padding: 10px 17px;
          border: 1px solid rgba(255,121,140,.25);
          border-radius: 11px;
          background: rgba(194,64,91,.11);
          color: #ff9dab;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: .2s ease;
        }

        .worker-jobs-page .danger-button:hover {
          background: rgba(194,64,91,.22);
          border-color: rgba(255,121,140,.45);
        }

        .jobs-waiting-message {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 11px 14px;
          border: 1px solid rgba(245,192,103,.2);
          border-radius: 10px;
          background: rgba(186,131,49,.1);
          color: #f0ca8a;
          font-size: 11px;
          font-weight: 700;
        }

        .worker-job-progress {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 15px;
          margin-top: 14px;
          border: 1px solid rgba(112,180,247,.14);
          border-radius: 12px;
          background: rgba(6,19,37,.4);
        }

        .worker-job-progress-label {
          color: #809ab7;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.4px;
        }

        .worker-job-progress strong {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #a9d9ff;
          font-size: 11px;
          font-weight: 850;
        }

        .worker-job-progress strong::before {
          content: "";
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #64c5ff;
          box-shadow: 0 0 10px rgba(100,197,255,.65);
        }

        .success-message {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 14px 0 0;
          color: #76dfc1;
          font-size: 11px;
          line-height: 1.6;
        }

        .success-message svg {
          flex-shrink: 0;
        }

        /* PIPELINE */
        .jobs-pipeline {
          padding: 21px;
          margin-bottom: 22px;
          border: 1px solid rgba(125,177,230,.15);
          border-radius: 18px;
          background: rgba(7,19,36,.35);
        }

        .jobs-pipeline-heading {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 21px;
          color: #b9d9fa;
          font-size: 11px;
          font-weight: 850;
          letter-spacing: 1px;
        }

        .jobs-pipeline-steps {
          display: grid;
          grid-template-columns: repeat(5,minmax(0,1fr));
          gap: 8px;
        }

        .jobs-pipeline-step {
          position: relative;
          min-width: 0;
          text-align: center;
        }

        .jobs-pipeline-step:not(:last-child)::after {
          content: "";
          position: absolute;
          z-index: 0;
          top: 17px;
          left: calc(50% + 21px);
          width: calc(100% - 34px);
          height: 2px;
          background: rgba(122,164,209,.19);
        }

        .jobs-pipeline-icon {
          position: relative;
          z-index: 1;
          width: 35px;
          height: 35px;
          display: grid;
          place-items: center;
          margin: 0 auto 9px;
          border: 1px solid rgba(122,171,222,.19);
          border-radius: 11px;
          background: #142943;
          color: #8ca9c9;
        }

        .jobs-pipeline-step.done .jobs-pipeline-icon {
          border-color: rgba(93,218,181,.3);
          background: rgba(41,158,124,.18);
          color: #6fe1c1;
        }

        .jobs-pipeline-step.current .jobs-pipeline-icon {
          border-color: rgba(105,187,255,.55);
          background: rgba(57,132,209,.25);
          color: #a9dcff;
          box-shadow: 0 0 20px rgba(83,166,255,.17);
        }

        .jobs-pipeline-step span {
          display: block;
          color: #829ab6;
          font-size: 9px;
          font-weight: 750;
          line-height: 1.5;
        }

        .jobs-pipeline-step.done span,
        .jobs-pipeline-step.current span {
          color: #c1ddf7;
        }

        .worker-jobs-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 16px 25px;
          border-top: 1px solid rgba(132,174,220,.11);
          color: #8299b4;
          font-size: 10px;
        }

        .worker-jobs-footer span {
          display: inline-flex;
          align-items: center;
          gap: 7px;
        }

        .worker-jobs-footer svg {
          color: #79c5ff;
        }

        /* RESPONSIVE */
        @media (max-width: 1050px) {
          .worker-jobs-summary {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }

          .jobs-hero {
            grid-template-columns: minmax(0,1.05fr) minmax(0,.95fr);
            min-height: 300px;
          }

          .jobs-hero-content {
            padding: 22px 15px 22px 22px;
          }

          .jobs-hero-video-frame,
          .jobs-hero-video-frame video {
            min-height: 270px;
          }
        }

        @media (max-width: 700px) {
          .worker-jobs-page {
            padding: 20px 14px 45px;
          }

          .jobs-hero {
            grid-template-columns: 1fr;
            gap: 15px;
            padding: 13px;
          }

          .jobs-hero-content {
            padding: 20px 13px 10px;
          }

          .jobs-hero-video-frame {
            min-height: 230px;
          }

          .jobs-hero-video-frame video {
            min-height: 230px;
          }

          .jobs-hero h1 {
            font-size: 39px;
          }

          .worker-jobs-profile-alert {
            align-items: flex-start;
            flex-wrap: wrap;
          }

          .worker-jobs-profile-alert .primary-button {
            width: 100%;
          }

          .worker-jobs-tab-header {
            padding: 19px 16px;
          }

          .worker-jobs-tabs {
            padding: 0 12px;
            overflow-x: auto;
          }

          .worker-jobs-tab {
            flex-shrink: 0;
            padding: 14px 10px;
            font-size: 10px;
          }

          .worker-jobs-content {
            padding: 16px;
          }

          .jobs-pipeline {
            padding: 16px 10px;
          }

          .jobs-pipeline-step span {
            font-size: 8px;
          }

          .jobs-pipeline-step:not(:last-child)::after {
            left: calc(50% + 18px);
            width: calc(100% - 25px);
          }

          .jobs-pipeline-icon {
            width: 31px;
            height: 31px;
          }
        }

        @media (max-width: 440px) {
          .jobs-topbar {
            align-items: flex-start;
            flex-direction: column;
          }

          .jobs-topbar-right {
            width: 100%;
            justify-content: flex-start;
          }

          .jobs-live-indicator {
            align-self: flex-start;
          }

          .worker-jobs-summary {
            gap: 9px;
          }

          .worker-jobs-summary-card {
            align-items: flex-start;
            flex-direction: column;
            gap: 10px;
            padding: 14px;
          }

          .worker-jobs-summary-card strong {
            font-size: 21px;
          }

          .worker-jobs-summary-card span {
            font-size: 9px;
          }

          .worker-jobs-tab-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .worker-jobs-refresh {
            width: 100%;
            justify-content: center;
          }

          .jobs-content-heading {
            align-items: flex-start;
          }

          .jobs-count-label {
            display: none;
          }

          .worker-request-card {
            padding: 13px;
          }

          .request-actions {
            align-items: stretch;
            flex-direction: column;
          }

          .request-actions button {
            width: 100%;
          }

          .jobs-pipeline-step span {
            font-size: 7px;
          }

          .worker-jobs-footer {
            padding: 14px 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .worker-jobs-page *,
          .worker-jobs-page *::before,
          .worker-jobs-page *::after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      <div className="jobs-shell">
        <div className="jobs-topbar">
          <motion.button
            type="button"
            className="back-button"
            onClick={() => navigate("/worker")}
            whileHover={{ x: -4 }}
            whileTap={{ scale: 0.96 }}
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </motion.button>

          <div className="jobs-topbar-right">
            <motion.button
              type="button"
              className="worker-jobs-support-button"
              onClick={() => setShowWorkerSupport(true)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
            >
              <Headset size={17} />
              Help & Support
            </motion.button>

            <div className="jobs-live-indicator">
              <span className="jobs-live-dot" />
              JOB OPERATIONS CENTER
            </div>
          </div>
        </div>

        {/* HERO */}
        <motion.section
          className="jobs-hero"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
        >
          <div className="jobs-hero-content">
            <span className="jobs-hero-kicker">
              <Sparkles size={14} />
              HOMEGENIX WORKFORCE COMMAND
            </span>

            <h1>
              Your Jobs.
              <span>Your Progress.</span>
            </h1>

            <p className="jobs-hero-description">
              Welcome back, {workerName}. Manage customer requests,
              control your service workflow and turn every completed
              job into professional growth.
            </p>

            <div className="jobs-hero-footer">
              <span className="jobs-hero-chip">
                <Wrench size={14} />
                {profession || "Worker Workspace"}
              </span>

              <span className="jobs-hero-chip">
                <ShieldCheck size={14} />
                Professional Job Management
              </span>
            </div>
          </div>

          {/* VIDEO - NO TEXT OR OVERLAY */}
          <div className="jobs-hero-video-frame">
            <video
              src="/videos/myjobs.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
            />
          </div>
        </motion.section>

        {!hasWorkerProfile && (
          <motion.div
            className="worker-jobs-profile-alert"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="worker-jobs-alert-icon">
              <UserRound size={25} />
            </div>

            <div>
              <h3>Complete your worker profile</h3>
              <p>
                Add your profession and profile information to start
                receiving matching customer requests.
              </p>
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={() => navigate("/worker/profile")}
            >
              Complete Profile
              <ArrowRight size={17} />
            </button>
          </motion.div>
        )}

        <section className="worker-jobs-summary">
          {[
            {
              title: "Incoming Requests",
              value: incoming.length,
              icon: BriefcaseBusiness,
            },
            {
              title: "Active Jobs",
              value: activeJobs.length,
              icon: Activity,
            },
            {
              title: "Completed Jobs",
              value: completedJobs.length,
              icon: CheckCircle,
            },
            {
              title: "Total Earnings",
              value: formatCurrency(totalEarnings),
              icon: Wallet,
            },
          ].map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.title}
                className="worker-jobs-summary-card"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                whileHover={{ y: -5 }}
              >
                <div className="worker-jobs-summary-icon">
                  <Icon size={21} />
                </div>

                <div>
                  <span>{item.title}</span>
                  <strong>{item.value}</strong>
                </div>
              </motion.div>
            );
          })}
        </section>

        <AnimatePresence>
          {message && (
            <motion.div
              className="worker-jobs-feedback"
              initial={{ opacity: 0, height: 0, y: -8 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0 }}
            >
              <span>{message}</span>

              <button
                type="button"
                onClick={() => setMessage("")}
                aria-label="Dismiss message"
              >
                <X size={17} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <section className="worker-jobs-container">
          <div className="worker-jobs-tab-header">
            <div>
              <h2>Job Management</h2>
              <p>
                Your complete customer booking and service control center.
              </p>
            </div>

            <button
              type="button"
              className="worker-jobs-refresh"
              onClick={refreshJobs}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          <div className="worker-jobs-tabs">
            {tabs.map((tab) => {
              const Icon = tab.icon;

              const count =
                tab.id === "requests"
                  ? incoming.length
                  : tab.id === "active"
                    ? activeJobs.length
                    : completedJobs.length;

              return (
                <button
                  key={tab.id}
                  type="button"
                  className={
                    activeTab === tab.id
                      ? "worker-jobs-tab active"
                      : "worker-jobs-tab"
                  }
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMessage("");
                  }}
                >
                  <Icon size={15} />
                  {tab.label}
                  <span>{count}</span>
                </button>
              );
            })}
          </div>

          <div className="worker-jobs-content">
            <div className="jobs-content-heading">
              <div>
                <div className="jobs-content-icon">
                  <CurrentIcon size={19} />
                </div>

                <div>
                  <h3>
                    {tabs.find((tab) => tab.id === activeTab)?.label}
                  </h3>

                  <p>{currentDescription[activeTab]}</p>
                </div>
              </div>

              <span className="jobs-count-label">
                {String(currentCount).padStart(2, "0")} RECORDS
              </span>
            </div>

            {/* INCOMING REQUESTS */}
            {activeTab === "requests" && (
              <div className="bookings-list">
                {!hasWorkerProfile ? (
                  <div className="jobs-empty-state">
                    <div className="jobs-empty-visual">
                      <UserRound size={38} />
                    </div>

                    <h3>Your professional workspace is waiting</h3>

                    <p>
                      Add your name and profession to activate your
                      job matching system. Once your profile is ready,
                      customer requests matching your service will
                      appear here.
                    </p>

                    <button
                      type="button"
                      className="jobs-empty-action"
                      onClick={() => navigate("/worker/profile")}
                    >
                      Set Up Worker Profile
                      <ArrowRight size={15} />
                    </button>
                  </div>
                ) : incoming.length === 0 ? (
                  <div className="jobs-empty-state">
                    <div className="jobs-empty-visual">
                      <Radio size={38} />
                    </div>

                    <h3>You're ready for your next opportunity</h3>

                    <p>
                      No new {profession} requests are available right now.
                      Keep your availability enabled on your dashboard.
                      Matching customer requests will appear here.
                    </p>

                    <button
                      type="button"
                      className="jobs-empty-action"
                      onClick={() => navigate("/worker")}
                    >
                      <Gauge size={15} />
                      View Availability
                      <ArrowRight size={15} />
                    </button>
                  </div>
                ) : (
                  incoming.map((booking, index) => (
                    <motion.div
                      className="worker-request-card"
                      key={booking.id}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.06 }}
                      layout
                    >
                      <BookingCard booking={booking} />

                      <div className="history-details">
                        <span>
                          <MapPin size={15} />
                          {booking.location || "Location not provided"}
                        </span>

                        <span>
                          <Clock size={15} />
                          {booking.time || "Flexible time"}
                        </span>

                        <span>
                          <CalendarDays size={15} />
                          {booking.date || "Date not provided"}
                        </span>
                      </div>

                      <div className="request-actions">
                        <button
                          type="button"
                          className="jobs-action-button"
                          onClick={() => acceptJob(booking)}
                          disabled={!available}
                        >
                          <CheckCircle size={17} />
                          Accept Job
                          <ArrowRight size={16} />
                        </button>

                        <button
                          type="button"
                          className="danger-button"
                          onClick={() => rejectJob(booking)}
                        >
                          Reject Request
                        </button>
                      </div>

                      {!available && (
                        <div
                          className="jobs-waiting-message"
                          style={{ marginTop: 13 }}
                        >
                          <Clock size={16} />
                          You are currently unavailable. Enable availability
                          from your dashboard to accept jobs.
                        </div>
                      )}
                    </motion.div>
                  ))
                )}
              </div>
            )}

            {/* ACTIVE JOBS */}
            {activeTab === "active" && (
              <div className="bookings-list">
                {activeJobs.length === 0 ? (
                  <div className="jobs-empty-state">
                    <div className="jobs-empty-visual">
                      <Activity size={38} />
                    </div>

                    <h3>Your active job space is clear</h3>

                    <p>
                      Once you accept a customer request, it will appear
                      here. You can manage arrival, authorization,
                      service progress and completion from this section.
                    </p>

                    <button
                      type="button"
                      className="jobs-empty-action"
                      onClick={() => setActiveTab("requests")}
                    >
                      Explore Incoming Requests
                      <ArrowRight size={15} />
                    </button>
                  </div>
                ) : (
                  activeJobs.map((booking, index) => {
                    const currentStep = getStatusStep(booking.status);

                    const pipeline = [
                      { label: "Accepted", icon: CheckCircle },
                      { label: "Arrived", icon: MapPin },
                      { label: "Approval", icon: ShieldCheck },
                      { label: "Verified", icon: Award },
                      { label: "Service Started", icon: Zap },
                    ];

                    return (
                      <motion.div
                        className="worker-request-card"
                        key={booking.id}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.06 }}
                        layout
                      >
                        <BookingCard booking={booking} />

                        <div className="worker-job-progress">
                          <span className="worker-job-progress-label">
                            CURRENT JOB STATUS
                          </span>

                          <strong>{getStatusLabel(booking.status)}</strong>
                        </div>

                        <div className="jobs-pipeline">
                          <div className="jobs-pipeline-heading">
                            <Activity size={15} />
                            SERVICE PROGRESS
                          </div>

                          <div className="jobs-pipeline-steps">
                            {pipeline.map((step, stepIndex) => {
                              const Icon = step.icon;

                              const done =
                                stepIndex < currentStep ||
                                (booking.status === "SERVICE_STARTED" &&
                                  stepIndex === 4);

                              const current =
                                stepIndex === currentStep &&
                                booking.status !== "AUTHORIZATION_REQUESTED";

                              return (
                                <div
                                  key={step.label}
                                  className={[
                                    "jobs-pipeline-step",
                                    done ? "done" : "",
                                    current ? "current" : "",
                                  ].join(" ")}
                                >
                                  <div className="jobs-pipeline-icon">
                                    <Icon size={16} />
                                  </div>

                                  <span>{step.label}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="request-actions">
                          {renderActiveActions(booking)}
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            )}

            {/* COMPLETED JOBS */}
            {activeTab === "completed" && (
              <div className="bookings-list">
                {completedJobs.length === 0 ? (
                  <div className="jobs-empty-state">
                    <div className="jobs-empty-visual">
                      <Award size={38} />
                    </div>

                    <h3>Your achievements will appear here</h3>

                    <p>
                      Every successfully completed service booking
                      will be recorded here, together with your
                      service earnings and customer tips.
                    </p>

                    <button
                      type="button"
                      className="jobs-empty-action"
                      onClick={() => navigate("/worker/earnings")}
                    >
                      View Earnings Dashboard
                      <ArrowRight size={15} />
                    </button>
                  </div>
                ) : (
                  completedJobs.map((booking, index) => {
                    const earned =
                      Number(booking.amount || 0) +
                      Number(booking.tip || 0);

                    return (
                      <motion.div
                        className="worker-request-card"
                        key={booking.id}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.06 }}
                        layout
                      >
                        <BookingCard booking={booking} />

                        <div className="history-details">
                          <span>
                            <Wallet size={16} />
                            Earned: {formatCurrency(earned)}
                          </span>

                          {Number(booking.tip || 0) > 0 && (
                            <span>
                              <Sparkles size={15} />
                              Customer tip: {formatCurrency(booking.tip)}
                            </span>
                          )}
                        </div>

                        <p className="success-message">
                          <CheckCircle size={16} />

                          {booking.status === "CLOSED"
                            ? "Booking closed"
                            : "Payment confirmed — booking completed"}
                        </p>
                      </motion.div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div className="worker-jobs-footer">
            <span>
              <Activity size={14} />
              HOMEGENIX JOB OPERATIONS
            </span>

            <span>
              Showing {currentCount} {currentCount === 1 ? "job" : "jobs"}
            </span>
          </div>
        </section>

        <div
          className="payment-note"
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            padding: "15px 17px",
            marginTop: 20,
            border: "1px solid rgba(128,169,214,.12)",
            borderRadius: 13,
            background: "rgba(19,36,59,.54)",
            color: "#91a7c1",
            fontSize: 11,
            lineHeight: 1.7,
          }}
        >
          <ShieldCheck
            size={17}
            style={{ flexShrink: 0, color: "#83c6ff" }}
          />

          <span>
            Job status updates are reflected through the HOMEGENIX
            demonstration booking system. Customer authorization and
            final payment confirmation remain part of the booking workflow.
          </span>
        </div>

        {/* WORKER HELP & SUPPORT POPUP */}
        <AnimatePresence>
          {showWorkerSupport && (
            <WorkerSupportModal
              onClose={() => setShowWorkerSupport(false)}
            />
          )}
        </AnimatePresence>

        {/* PAYMENT QR MODAL */}
        {/* WORKER PAYMENT CONFIRMATION MODAL */}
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
      </div>
    </div>
  );
}
