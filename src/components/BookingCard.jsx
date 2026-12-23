
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import {
  CalendarDays,
  Clock,
  MapPin,
  UserRound,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
  ClipboardList,
  Wrench,
  Navigation,
  ShieldCheck,
  PackageCheck,
  Image as ImageIcon,
  ExternalLink,
  KeyRound,
  LoaderCircle,
  AlertCircle,
  Play,
  Star,
  X,
} from "lucide-react";

// Exactly six customer-facing booking stages.
// AUTHORIZATION_REQUESTED and VERIFIED both belong to Verification.
const BOOKING_STEPS = [
  { status: "REQUESTED", label: "Request Sent", icon: ClipboardList },
  { status: "ACCEPTED", label: "Worker Accepted", icon: UserRound },
  { status: "ARRIVED", label: "Worker Arrived", icon: Navigation },
  { status: "VERIFICATION", label: "Verification", icon: ShieldCheck },
  { status: "SERVICE_STARTED", label: "Service Started", icon: Wrench },
  { status: "COMPLETED", label: "Completed", icon: PackageCheck },
];

const STATUS_DETAILS = {
  REQUESTED: {
    label: "Request Sent",
    description: "Your request is waiting for the assigned worker.",
    className: "requested",
    step: 0,
  },

  ACCEPTED: {
    label: "Worker Accepted",
    description: "A professional has accepted your request.",
    className: "accepted",
    step: 1,
  },

  ARRIVED: {
    label: "Worker Arrived",
    description: "Your professional has reached the location.",
    className: "arrived",
    step: 2,
  },

  AUTHORIZATION_REQUESTED: {
    label: "Verification",
    description: "Your professional is waiting for your booking verification.",
    className: "authorization",
    step: 3,
  },

  VERIFIED: {
    label: "Verification",
    description: "Your booking has been successfully verified.",
    className: "verified",
    step: 3,
  },

  SERVICE_STARTED: {
    label: "Service Started",
    description: "You confirmed that the service has started.",
    className: "in-progress",
    step: 4,
  },

  // Legacy compatibility for any older booking records.
  IN_PROGRESS: {
    label: "Service Started",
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
    label: "Request Rejected",
    description: "This request was declined by the assigned professional.",
    className: "rejected",
    step: -1,
  },

  CLOSED: {
    label: "Booking Closed",
    description: "This booking is closed.",
    className: "closed",
    step: -1,
  },

  CANCELLED: {
    label: "Booking Cancelled",
    description: "This booking has been cancelled.",
    className: "cancelled",
    step: -1,
  },
};

export default function BookingCard({
  booking,
  onConfirmArrival,
  confirmingArrivalId,
  onVerifyCode,
  verifyingBookingId,
  onServiceStarted,
  serviceStartedId,
  onSubmitRating,
  showRatingAction = true,

}) {
  const [expanded, setExpanded] = useState(false);

  const [verificationCode, setVerificationCode] = useState("");
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationSuccess, setVerificationSuccess] = useState(false);
  const [submittingCode, setSubmittingCode] = useState(false);

  // Customer rating states
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [ratingLoading, setRatingLoading] = useState(false);
  const [ratingMessage, setRatingMessage] = useState("");

  const status = booking.status || "REQUESTED";
  const statusDetails = STATUS_DETAILS[status] || STATUS_DETAILS.REQUESTED;

  const customerServiceStarted =
    booking.customerServiceStarted === true;

  const isServiceStarted =
    status === "SERVICE_STARTED" ||
    status === "IN_PROGRESS" ||
    customerServiceStarted;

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

  // Correct six-stage progress index.
  const currentStep = isServiceStarted
    ? 4
    : statusDetails.step;

  const isTerminal = [
    "COMPLETED",
    "REJECTED",
    "CLOSED",
    "CANCELLED",
  ].includes(status);

  const isConfirming = confirmingArrivalId === booking.id;

  const isVerifying =
    submittingCode || verifyingBookingId === booking.id;

  // Preserve customer arrival confirmation.
  const canConfirmArrival =
    status === "ACCEPTED" &&
    typeof onConfirmArrival === "function";

  // Show verification after arrival or when the worker requests authorization.
  const canVerifyCode =
    ["ARRIVED", "AUTHORIZATION_REQUESTED"].includes(status) &&
    typeof onVerifyCode === "function";

  const photoUrls = Array.isArray(booking.photoUrls)
    ? booking.photoUrls.filter(
        (url) =>
          typeof url === "string" &&
          url.startsWith("https://")
      )
    : [];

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

  const bookingReference =
    booking.bookingCode ||
    booking.displayId ||
    booking.id ||
    "Not available";

  const handleConfirmArrival = () => {
    if (!onConfirmArrival || isConfirming) return;
    onConfirmArrival(booking.id);
  };

  const handleVerifyCode = async (event) => {
    event.preventDefault();

    const enteredCode = verificationCode.trim().toUpperCase();

    if (!enteredCode) {
      setVerificationSuccess(false);
      setVerificationMessage(
        "Please enter the verification code."
      );
      return;
    }

    if (isVerifying || !onVerifyCode) return;

    setSubmittingCode(true);
    setVerificationMessage("");

    try {
      const result = await onVerifyCode(
        booking.id,
        enteredCode
      );

      if (result?.success) {
        setVerificationSuccess(true);
        setVerificationMessage(
          result.message ||
            "Booking verified successfully!"
        );
        setVerificationCode("");
      } else {
        setVerificationSuccess(false);
        setVerificationMessage(
          result?.message ||
            "Incorrect verification code. Please try again."
        );
      }
    } catch (error) {
      setVerificationSuccess(false);
      setVerificationMessage(
        error?.message ||
          "Verification failed. Please try again."
      );
    } finally {
      setSubmittingCode(false);
    }
  };

  // Submit customer rating.
  const handleSubmitRating = async () => {
    if (!selectedRating) {
      setRatingMessage("Please select a star rating.");
      return;
    }

    if (ratingLoading || !onSubmitRating) return;

    setRatingLoading(true);
    setRatingMessage("");

    try {
      const result = await onSubmitRating(
        booking.id,
        selectedRating,
        reviewText
      );

      if (result?.success) {
        setShowRatingModal(false);
        setRatingMessage(
          result.message ||
            "Your rating has been submitted."
        );
        setReviewText("");
      } else {
        setRatingMessage(
          result?.message || "Unable to submit rating."
        );
      }
    } catch (error) {
      setRatingMessage(
        error?.message || "Unable to submit rating."
      );
    } finally {
      setRatingLoading(false);
    }
  };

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
            <h3>{booking.service || "Home Service"}</h3>
            <span>ID: {bookingReference}</span>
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

      {/* UPLOADED BOOKING PHOTOS */}

      {photoUrls.length > 0 && (
        <div className="hg-booking-photos">
          <div className="hg-booking-photos-heading">
            <ImageIcon size={17} />
            <strong>Problem Photos</strong>
            <span>{photoUrls.length} uploaded</span>
          </div>

          <div className="hg-booking-photos-grid">
            {photoUrls.map((url, index) => (
              <a
                key={`${booking.id || "booking"}-photo-${index}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="hg-booking-photo-link"
                aria-label={`Open booking photo ${index + 1}`}
              >
                <img
                  src={url}
                  alt={`Problem photo ${index + 1}`}
                  loading="lazy"
                />

                <span className="hg-booking-photo-open">
                  <ExternalLink size={14} />
                </span>
              </a>
            ))}
          </div>

          <p className="hg-booking-photos-note">
            Uploaded photos are visible to the customer and
            assigned professional.
          </p>
        </div>
      )}

      {/* SIX-STAGE PROGRESS TRACKER */}

      {!isTerminal && (
        <div className="hg-booking-progress">
          <div className="hg-booking-progress-heading">
            <span>Booking progress</span>

            <strong>
              {currentStep >= 0 ? currentStep + 1 : 1}/
              {BOOKING_STEPS.length}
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
            {isServiceStarted
              ? "You confirmed that the service has started."
              : statusDetails.description}
          </p>
        </div>
      )}

      {/* TERMINAL STATUS MESSAGE */}

      {isTerminal && (
        <div
          className={`hg-booking-terminal ${statusDetails.className}`}
        >
          {statusDetails.description}
        </div>
      )}

      {/* AMOUNT AND ACTION BUTTONS */}

      <div className="hg-booking-card-footer">
        <div className="hg-booking-price">
          <span>Total offered</span>
          <strong>
            ₹{totalAmount.toLocaleString("en-IN")}
          </strong>
        </div>

        {/* CUSTOMER RATING */}

        {showRatingAction && status === "COMPLETED" && (
          <div style={{ marginLeft: "12px" }}>
            {booking.ratingSubmitted ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  color: "#16a34a",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                <Star
                  size={17}
                  fill="#f59e0b"
                  color="#f59e0b"
                />
                Rated {booking.customerRating}/5
              </div>
            ) : (
              <button
                type="button"
                className="hg-booking-expand"
                onClick={() => {
                  setRatingMessage("");
                  setShowRatingModal(true);
                }}
              >
                <Star size={16} />
                Rate Now
              </button>
            )}
          </div>
        )}

        {/* CUSTOMER CONFIRMS SERVICE STARTED */}

        {status === "VERIFIED" && (
          <button
            type="button"
            className="hg-booking-expand"
            onClick={() => onServiceStarted?.(booking.id)}
            disabled={
              customerServiceStarted ||
              !onServiceStarted ||
              serviceStartedId === booking.id
            }
            style={{
              marginLeft: "16px",
              opacity:
                customerServiceStarted ||
                serviceStartedId === booking.id
                  ? 0.75
                  : 1,
              cursor:
                customerServiceStarted ||
                serviceStartedId === booking.id
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            {customerServiceStarted ? (
              <CheckCircle2 size={16} />
            ) : (
              <Play size={16} />
            )}

            {customerServiceStarted
              ? "Service Started Confirmed"
              : serviceStartedId === booking.id
                ? "Updating..."
                : "Service Started"}
          </button>
        )}

        <div className="hg-booking-card-actions">
          {/* CUSTOMER ARRIVAL CONFIRMATION */}

          {canConfirmArrival && (
            <button
              type="button"
              className="hg-booking-expand"
              onClick={handleConfirmArrival}
              disabled={isConfirming}
            >
              <Navigation size={16} />

              {isConfirming
                ? "Confirming..."
                : "Worker Arrived"}
            </button>
          )}

          <button
            type="button"
            className="hg-booking-expand"
            onClick={() =>
              setExpanded((previous) => !previous)
            }
          >
            {expanded ? "Hide details" : "View details"}

            {expanded ? (
              <ChevronUp size={17} />
            ) : (
              <ChevronDown size={17} />
            )}
          </button>
        </div>
      </div>

      {/* VERIFICATION CODE */}

      {canVerifyCode && (
        <form
          onSubmit={handleVerifyCode}
          style={{
            marginTop: "20px",
            padding: "18px",
            borderRadius: "14px",
            background: "rgba(59, 130, 246, 0.07)",
            border: "1px solid rgba(59, 130, 246, 0.2)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "9px",
              marginBottom: "8px",
            }}
          >
            <KeyRound size={19} color="#3b82f6" />

            <strong style={{ fontSize: "15px" }}>
              Booking Verification
            </strong>
          </div>

          <p
            style={{
              fontSize: "13px",
              color: "var(--text-secondary, #64748b)",
              margin: "0 0 14px",
              lineHeight: 1.6,
            }}
          >
            Ask your professional for the verification code
            and enter it below. Your booking will be verified
            after successful verification.
          </p>

          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <input
              type="text"
              value={verificationCode}
              onChange={(event) => {
                setVerificationCode(
                  event.target.value.toUpperCase()
                );
                setVerificationMessage("");
              }}
              placeholder="Enter verification code"
              autoComplete="off"
              maxLength={40}
              disabled={isVerifying}
              style={{
                flex: "1 1 190px",
                minWidth: 0,
                padding: "12px 14px",
                borderRadius: "9px",
                border:
                  "1px solid var(--border-color, #cbd5e1)",
                background: "var(--card-bg, #ffffff)",
                color: "var(--text-primary, #0f172a)",
                outline: "none",
                fontSize: "14px",
                fontWeight: 600,
                letterSpacing: "1px",
              }}
            />

            <button
              type="submit"
              className="hg-booking-expand"
              disabled={
                isVerifying || !verificationCode.trim()
              }
              style={{
                justifyContent: "center",
                opacity:
                  isVerifying || !verificationCode.trim()
                    ? 0.65
                    : 1,
                cursor:
                  isVerifying || !verificationCode.trim()
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              {isVerifying ? (
                <>
                  <LoaderCircle size={16} />
                  Verifying...
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  Verify Code
                </>
              )}
            </button>
          </div>

          {verificationMessage && (
            <div
              role="status"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginTop: "12px",
                fontSize: "13px",
                fontWeight: 600,
                color: verificationSuccess
                  ? "#16a34a"
                  : "#dc2626",
              }}
            >
              {verificationSuccess ? (
                <CheckCircle2 size={17} />
              ) : (
                <AlertCircle size={17} />
              )}

              {verificationMessage}
            </div>
          )}
        </form>
      )}

      {/* VERIFIED / SERVICE STARTED MESSAGE */}

      {(status === "VERIFIED" || isServiceStarted) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "9px",
            marginTop: "18px",
            padding: "13px 15px",
            borderRadius: "11px",
            background: isServiceStarted
              ? "rgba(34, 197, 94, 0.12)"
              : "rgba(59, 130, 246, 0.09)",
            color: isServiceStarted
              ? "#16a34a"
              : "#2563eb",
            fontSize: "14px",
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={19} />

          {isServiceStarted
            ? "You confirmed that the service has started. Your professional has been notified."
            : "Booking verification completed successfully. You can now confirm when the service starts."}
        </div>
      )}

      {/* EXPANDED DETAILS */}

      <AnimatePresence>
        {expanded && (
          <motion.div
            className="hg-booking-expanded"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="hg-booking-expanded-inner">
              <div>
                <span>Booking reference</span>
                <strong>{bookingReference}</strong>
              </div>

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

      {/* CUSTOMER RATING MODAL */}

      <AnimatePresence>
        {showRatingModal && showRatingAction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 9999,
              background: "rgba(5, 15, 35, 0.75)",
              backdropFilter: "blur(7px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
            }}
            onClick={(event) => {
              if (
                event.target === event.currentTarget &&
                !ratingLoading
              ) {
                setShowRatingModal(false);
              }
            }}
          >
            <motion.div
              initial={{
                opacity: 0,
                scale: 0.9,
                y: 20,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.9,
                y: 20,
              }}
              transition={{ duration: 0.25 }}
              style={{
                width: "100%",
                maxWidth: "410px",
                padding: "28px",
                borderRadius: "20px",
                background: "var(--card-bg, #ffffff)",
                color: "var(--text-primary, #0f172a)",
                boxShadow: "0 25px 80px rgba(0,0,0,0.3)",
                position: "relative",
                textAlign: "center",
              }}
            >
              <button
                type="button"
                onClick={() => setShowRatingModal(false)}
                disabled={ratingLoading}
                style={{
                  position: "absolute",
                  top: "14px",
                  right: "14px",
                  border: "none",
                  background: "transparent",
                  color: "inherit",
                  cursor: "pointer",
                }}
              >
                <X size={20} />
              </button>

              <div
                style={{
                  fontSize: "35px",
                  marginBottom: "10px",
                }}
              >
                ⭐
              </div>

              <h3
                style={{
                  margin: "0 0 8px",
                  fontSize: "21px",
                }}
              >
                Rate Your Experience
              </h3>

              <p
                style={{
                  color: "var(--text-secondary, #64748b)",
                  fontSize: "13px",
                  marginBottom: "22px",
                }}
              >
                How was your HOMEGENIX service?
              </p>

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: "9px",
                  marginBottom: "20px",
                }}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    disabled={ratingLoading}
                    onClick={() => {
                      setSelectedRating(star);
                      setRatingMessage("");
                    }}
                    aria-label={`Rate ${star} out of 5 stars`}
                    style={{
                      border: "none",
                      background: "transparent",
                      cursor: "pointer",
                      padding: "4px",
                      color:
                        star <= selectedRating
                          ? "#f59e0b"
                          : "#cbd5e1",
                    }}
                  >
                    <Star
                      size={34}
                      fill={
                        star <= selectedRating
                          ? "#f59e0b"
                          : "transparent"
                      }
                    />
                  </button>
                ))}
              </div>

              <textarea
                value={reviewText}
                onChange={(event) =>
                  setReviewText(
                    event.target.value.slice(0, 1000)
                  )
                }
                placeholder="Share your experience (optional)"
                rows={3}
                disabled={ratingLoading}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "13px",
                  borderRadius: "11px",
                  border:
                    "1px solid var(--border-color, #cbd5e1)",
                  background: "var(--input-bg, #ffffff)",
                  color: "inherit",
                  resize: "vertical",
                  fontSize: "13px",
                  outline: "none",
                  marginBottom: "14px",
                }}
              />

              {ratingMessage && (
                <p
                  role="alert"
                  style={{
                    color: "#dc2626",
                    fontSize: "13px",
                    marginBottom: "12px",
                  }}
                >
                  {ratingMessage}
                </p>
              )}

              <button
                type="button"
                onClick={handleSubmitRating}
                disabled={
                  ratingLoading || selectedRating === 0
                }
                className="hg-booking-expand"
                style={{
                  width: "100%",
                  justifyContent: "center",
                  padding: "13px",
                  opacity:
                    ratingLoading || selectedRating === 0
                      ? 0.6
                      : 1,
                }}
              >
                {ratingLoading
                  ? "Submitting..."
                  : "Submit Rating"}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
