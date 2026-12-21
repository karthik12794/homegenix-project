
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import {
  CalendarDays,
  Clock,
  MapPin,
  UserRound,
  IndianRupee,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
  ClipboardList,
  Wrench,
  Navigation,
  ShieldCheck,
  PackageCheck,
} from "lucide-react";

const BOOKING_STEPS = [
  {
    status: "REQUESTED",
    label: "Request Sent",
    icon: ClipboardList,
  },
  {
    status: "ACCEPTED",
    label: "Worker Accepted",
    icon: UserRound,
  },
  {
    status: "ARRIVED",
    label: "Worker Arrived",
    icon: Navigation,
  },
  {
    status: "VERIFIED",
    label: "Verification",
    icon: ShieldCheck,
  },
  {
    status: "IN_PROGRESS",
    label: "Service Started",
    icon: Wrench,
  },
  {
    status: "COMPLETED",
    label: "Completed",
    icon: PackageCheck,
  },
];

const STATUS_DETAILS = {
  REQUESTED: {
    label: "Finding a professional",
    description: "Your request is waiting for a worker.",
    className: "requested",
    step: 0,
  },
  ACCEPTED: {
    label: "Worker accepted",
    description: "A professional has accepted your request.",
    className: "accepted",
    step: 1,
  },
  ARRIVED: {
    label: "Worker arrived",
    description: "Your professional has reached the location.",
    className: "arrived",
    step: 2,
  },
  AUTHORIZATION_REQUESTED: {
    label: "Authorization requested",
    description: "Waiting for your service authorization.",
    className: "authorization",
    step: 2,
  },
  VERIFIED: {
    label: "Verified",
    description: "Your service has been authorized.",
    className: "verified",
    step: 3,
  },
  IN_PROGRESS: {
    label: "Service in progress",
    description: "Your professional is working on the service.",
    className: "in-progress",
    step: 4,
  },
  COMPLETED: {
    label: "Completed",
    description: "Your service has been completed.",
    className: "completed",
    step: 5,
  },
  REJECTED: {
    label: "Request rejected",
    description: "This request needs another professional.",
    className: "rejected",
    step: -1,
  },
  CLOSED: {
    label: "Booking closed",
    description: "This booking is closed.",
    className: "closed",
    step: -1,
  },
  CANCELLED: {
    label: "Booking cancelled",
    description: "This booking has been cancelled.",
    className: "cancelled",
    step: -1,
  },
};

export default function BookingCard({ booking }) {
  const [expanded, setExpanded] = useState(false);

  const status = booking.status || "REQUESTED";

  const statusDetails =
    STATUS_DETAILS[status] || STATUS_DETAILS.REQUESTED;

  const amount = Number(booking.amount) || 0;
  const tip = Number(booking.tip) || 0;
  const totalAmount = amount + tip;

  const workerName =
    typeof booking.worker === "object"
      ? booking.worker?.name
      : booking.worker;

  const workerProfession =
    typeof booking.worker === "object"
      ? booking.worker?.profession
      : booking.workerProfession;

  const currentStep = statusDetails.step;

  const isTerminal = [
    "COMPLETED",
    "REJECTED",
    "CLOSED",
    "CANCELLED",
  ].includes(status);

  const formattedDate = booking.date
    ? new Date(`${booking.date}T00:00:00`).toLocaleDateString(
        "en-IN",
        {
          day: "numeric",
          month: "short",
          year: "numeric",
        }
      )
    : null;

  return (
    <motion.article
      className="hg-booking-card"
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* CARD HEADER */}

      <div className="hg-booking-card-header">
        <div className="hg-booking-service-info">
          <div className="hg-booking-service-icon">
            <Wrench size={21} />
          </div>

          <div>
            <h3>
              {booking.service || "Home Service"}
            </h3>

            <span>
              ID: {booking.id || "Not available"}
            </span>
          </div>
        </div>

        <span
          className={`hg-booking-status ${statusDetails.className}`}
        >
          <span className="hg-status-dot" />
          {statusDetails.label}
        </span>
      </div>

      {/* DESCRIPTION */}

      <div className="hg-booking-description">
        <p>
          {booking.problem ||
            "No problem description provided."}
        </p>
      </div>

      {/* BOOKING INFORMATION */}

      <div className="hg-booking-info-grid">

        {booking.location && (
          <div className="hg-booking-info-item">
            <MapPin size={16} />
            <span>{booking.location}</span>
          </div>
        )}

        {formattedDate && (
          <div className="hg-booking-info-item">
            <CalendarDays size={16} />
            <span>{formattedDate}</span>
          </div>
        )}

        {booking.time && (
          <div className="hg-booking-info-item">
            <Clock size={16} />
            <span>{booking.time}</span>
          </div>
        )}

        <div className="hg-booking-info-item">
          <UserRound size={16} />

          <span>
            {workerName || "Waiting for acceptance"}
          </span>
        </div>

      </div>

      {workerProfession && (
        <div className="hg-booking-worker-profession">
          Professional: {workerProfession}
        </div>
      )}

      {/* PROGRESS TRACKER */}

      {!isTerminal && (
        <div className="hg-booking-progress">

          <div className="hg-booking-progress-heading">
            <span>Booking progress</span>
            <strong>
              {currentStep + 1}/{BOOKING_STEPS.length}
            </strong>
          </div>

          <div className="hg-progress-track">
            {BOOKING_STEPS.map((step, index) => {
              const completed = index < currentStep;
              const active = index === currentStep;

              return (
                <div
                  key={step.status}
                  className={`hg-progress-step ${
                    completed
                      ? "completed"
                      : active
                        ? "active"
                        : ""
                  }`}
                  title={step.label}
                >
                  <div className="hg-progress-icon">
                    {completed ? (
                      <CheckCircle2 size={15} />
                    ) : active ? (
                      <step.icon size={15} />
                    ) : (
                      <Circle size={15} />
                    )}
                  </div>

                  <span>{step.label}</span>
                </div>
              );
            })}
          </div>

          <p className="hg-booking-status-message">
            {statusDetails.description}
          </p>

        </div>
      )}

      {/* TERMINAL STATUS MESSAGE */}

      {isTerminal && (
        <div className={`hg-booking-terminal ${statusDetails.className}`}>
          {statusDetails.description}
        </div>
      )}

      {/* AMOUNT AND EXPAND */}

      <div className="hg-booking-card-footer">

        <div className="hg-booking-price">
          <span>Total offered</span>

          <strong>
            ₹{totalAmount.toLocaleString("en-IN")}
          </strong>
        </div>

        <button
          type="button"
          className="hg-booking-expand"
          onClick={() => setExpanded((previous) => !previous)}
        >
          {expanded ? "Hide details" : "View details"}

          {expanded ? (
            <ChevronUp size={17} />
          ) : (
            <ChevronDown size={17} />
          )}
        </button>

      </div>

      {/* EXPANDED DETAILS */}

      <AnimatePresence>
        {expanded && (
          <motion.div
            className="hg-booking-expanded"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <div className="hg-booking-expanded-inner">

              <div>
                <span>Service amount</span>
                <strong>
                  ₹{amount.toLocaleString("en-IN")}
                </strong>
              </div>

              <div>
                <span>Optional tip</span>
                <strong>
                  ₹{tip.toLocaleString("en-IN")}
                </strong>
              </div>

              <div>
                <span>Payment status</span>
                <strong>
                  {booking.paymentStatus || "UNPAID"}
                </strong>
              </div>

              <div>
                <span>Created</span>
                <strong>
                  {booking.createdAt
                    ? new Date(
                        booking.createdAt
                      ).toLocaleString("en-IN")
                    : "Not available"}
                </strong>
              </div>

              {booking.acceptedAt && (
                <div>
                  <span>Accepted at</span>
                  <strong>
                    {new Date(
                      booking.acceptedAt
                    ).toLocaleString("en-IN")}
                  </strong>
                </div>
              )}

            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.article>
  );
}
