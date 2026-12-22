import { useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";

import {
  X,
  Upload,
  MapPin,
  CalendarDays,
  Clock,
  IndianRupee,
  ImagePlus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Send,
  ShieldCheck,
  Zap,
} from "lucide-react";

export default function BookingModal({ service, onClose, onSubmit }) {
  const [problem, setProblem] = useState("");
  const [location, setLocation] = useState("");
  const [amount, setAmount] = useState("");
  const [tip, setTip] = useState("0");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [photos, setPhotos] = useState([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successBooking, setSuccessBooking] = useState(null);

  const serviceName = service?.name || service || "Other Services";

  const today = new Date();

  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const offeredAmount = Number(amount) || 0;
  const extraTip = Number(tip) || 0;
  const totalAmount = offeredAmount + extraTip;

  const closeModal = useCallback(() => {
    if (!submitting) onClose?.();
  }, [submitting, onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") closeModal();
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [closeModal]);

  const updateField = (setter) => (event) => {
    setter(event.target.value);
    setError("");
  };

  const handlePhotos = (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    if (!selectedFiles.length) return;

    if (photos.length + selectedFiles.length > 5) {
      setError("You can upload a maximum of 5 photos.");
      event.target.value = "";
      return;
    }

    const invalidFile = selectedFiles.find(
      (file) => !file.type.startsWith("image/")
    );

    if (invalidFile) {
      setError("Please select image files only.");
      event.target.value = "";
      return;
    }

    const oversizedFile = selectedFiles.find(
      (file) => file.size > 5 * 1024 * 1024
    );

    if (oversizedFile) {
      setError("Each photo must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setPhotos((previous) => [...previous, ...selectedFiles]);
    setError("");
    event.target.value = "";
  };

  const removePhoto = (index) => {
    setPhotos((previous) =>
      previous.filter((_, photoIndex) => photoIndex !== index)
    );
    setError("");
  };

  // =====================================================
  // SUBMIT BOOKING
  // =====================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting || successBooking) return;

    setError("");

    if (problem.trim().length < 10) {
      setError("Please describe your problem in at least 10 characters.");
      return;
    }

    if (photos.length === 0) {
      setError("Please upload at least one problem photo to continue.");
      return;
    }

    if (location.trim().length < 5) {
      setError("Please enter a complete service location.");
      return;
    }

    if (
      !Number.isFinite(offeredAmount) ||
      offeredAmount <= 0 ||
      offeredAmount > 10000000
    ) {
      setError("Enter a valid offered amount between ₹1 and ₹1 crore.");
      return;
    }

    if (
      !Number.isFinite(extraTip) ||
      extraTip < 0 ||
      extraTip > 10000000
    ) {
      setError("Please enter a valid tip amount.");
      return;
    }

    if (date && date < minDate) {
      setError("Please select today or a future date.");
      return;
    }

    if (time && !date) {
      setError("Please select a preferred date before choosing a time.");
      return;
    }

    if (date && !time) {
      setError("Please select a preferred time.");
      return;
    }

    if (typeof onSubmit !== "function") {
      setError("Booking service is currently unavailable.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await onSubmit({
        service: serviceName,
        workerId: service?.workerId || null,
        workerProfileId: service?.workerProfileId || null,
        workerName: service?.workerName || null,
        demoWorkerId: service?.demoWorkerId || null,
        problem: problem.trim(),
        location: location.trim(),
        amount: offeredAmount,
        tip: extraTip,
        date,
        time,
        photos,
      });

      if (!result?.success) {
        throw new Error(
          result?.message || "Unable to submit your booking."
        );
      }

      // Show success and allow the user to close the modal.
      setSubmitting(false);
      setSuccessBooking(result);
    } catch (err) {
      console.error(
        "HOMEGENIX: Booking submission failed:",
        err
      );

      setError(
        err?.message ||
          "Unable to send your booking. Please try again."
      );

      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="hg-booking-overlay"
        initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
        animate={{ opacity: 1, backdropFilter: "blur(13px)" }}
        exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
        transition={{ duration: 0.35 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}
      >
        <style>{`
          .hg-booking-overlay {
            position: fixed;
            inset: 0;
            z-index: 99999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 22px;
            box-sizing: border-box;
            overflow-y: auto;
            background: rgba(3, 9, 23, 0.84);
            -webkit-backdrop-filter: blur(13px);
            backdrop-filter: blur(13px);
          }

          .hg-booking-overlay::before {
            content: "";
            position: fixed;
            width: 580px;
            height: 580px;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            border-radius: 50%;
            background: rgba(28, 112, 255, 0.14);
            filter: blur(100px);
            pointer-events: none;
          }

          .hg-booking-modal {
            position: relative;
            width: min(760px, 100%);
            max-height: min(880px, 91vh);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            isolation: isolate;
            border: 1px solid rgba(103, 181, 255, 0.38);
            border-radius: 27px;
            color: #edf6ff;
            background:
              radial-gradient(
                circle at 90% 0%,
                rgba(48, 130, 255, 0.19),
                transparent 35%
              ),
              linear-gradient(145deg, #142b4c 0%, #0c1b33 55%, #091629 100%);
            box-shadow:
              0 0 0 1px rgba(255,255,255,0.035),
              0 35px 110px rgba(0,0,0,0.7),
              0 0 65px rgba(35,128,255,0.16);
            transform-origin: center center;
          }

          .hg-booking-modal::before {
            content: "";
            position: absolute;
            z-index: 5;
            top: 0;
            left: -100%;
            width: 55%;
            height: 2px;
            background: linear-gradient(
              90deg,
              transparent,
              #8be0ff,
              #ffffff,
              transparent
            );
            box-shadow: 0 0 22px #43aaff;
            animation: hgBookingLightSweep 1.25s 0.25s ease forwards;
            pointer-events: none;
          }

          @keyframes hgBookingLightSweep {
            from { left: -60%; }
            to { left: 120%; }
          }

          .hg-booking-header {
            position: relative;
            flex-shrink: 0;
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 18px;
            padding: 28px 30px 23px;
            border-bottom: 1px solid rgba(255,255,255,0.09);
            background: rgba(255,255,255,0.025);
          }

          .hg-booking-eyebrow {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 12px;
            color: #80d8ff;
            font-size: 10px;
            font-weight: 850;
            letter-spacing: 1.8px;
          }

          .hg-booking-header h2 {
            margin: 0;
            color: #f5f9ff;
            font-size: clamp(23px, 4vw, 30px);
            font-weight: 850;
            letter-spacing: -0.8px;
          }

          .hg-booking-header p {
            margin: 8px 0 0;
            color: #a4b9d4;
            font-size: 13px;
            line-height: 1.6;
          }

          .hg-booking-close {
            width: 42px;
            height: 42px;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid rgba(255,255,255,0.13);
            border-radius: 13px;
            color: #dcecff;
            background: rgba(255,255,255,0.07);
            cursor: pointer;
            transition: 0.25s ease;
          }

          .hg-booking-close:hover:not(:disabled) {
            color: #ffffff;
            border-color: rgba(255,110,125,0.6);
            background: rgba(220,65,80,0.2);
            transform: rotate(90deg);
          }

          .hg-booking-close:disabled {
            opacity: 0.45;
            cursor: not-allowed;
          }

          .hg-booking-form {
            flex: 1;
            min-height: 0;
            overflow-y: auto;
            overscroll-behavior: contain;
            padding: 23px 30px 28px;
            scrollbar-width: thin;
            scrollbar-color: #397bbd transparent;
          }

          .hg-booking-form::-webkit-scrollbar {
            width: 6px;
          }

          .hg-booking-form::-webkit-scrollbar-thumb {
            border-radius: 20px;
            background: #397bbd;
          }

          .hg-booking-form > * {
            animation: hgBookingFieldReveal 0.55s ease both;
          }

          .hg-booking-form > *:nth-child(1) { animation-delay: 0.08s; }
          .hg-booking-form > *:nth-child(2) { animation-delay: 0.13s; }
          .hg-booking-form > *:nth-child(3) { animation-delay: 0.18s; }
          .hg-booking-form > *:nth-child(4) { animation-delay: 0.23s; }
          .hg-booking-form > *:nth-child(5) { animation-delay: 0.28s; }
          .hg-booking-form > *:nth-child(6) { animation-delay: 0.33s; }
          .hg-booking-form > *:nth-child(7) { animation-delay: 0.38s; }
          .hg-booking-form > *:nth-child(8) { animation-delay: 0.43s; }
          .hg-booking-form > *:nth-child(9) { animation-delay: 0.48s; }

          @keyframes hgBookingFieldReveal {
            from {
              opacity: 0;
              transform: translateY(13px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .hg-selected-service {
            display: flex;
            align-items: center;
            gap: 14px;
            padding: 15px 17px;
            margin-bottom: 23px;
            border: 1px solid rgba(89,172,255,0.25);
            border-radius: 16px;
            background: linear-gradient(
              110deg,
              rgba(39,125,235,0.17),
              rgba(43,160,220,0.055)
            );
          }

          .hg-selected-service-icon {
            width: 43px;
            height: 43px;
            flex-shrink: 0;
            display: grid;
            place-items: center;
            color: #79dbff;
            border: 1px solid rgba(104,197,255,0.25);
            border-radius: 13px;
            background: rgba(54,148,255,0.15);
          }

          .hg-selected-service span {
            display: block;
            margin-bottom: 5px;
            color: #83caff;
            font-size: 9px;
            font-weight: 850;
            letter-spacing: 1.4px;
          }

          .hg-selected-service strong {
            color: #f3f8ff;
            font-size: 16px;
            font-weight: 800;
          }

          .hg-booking-field {
            min-width: 0;
            margin-bottom: 19px;
          }

          .hg-booking-field > label:not(.hg-upload-area) {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 9px;
            color: #dceaff;
            font-size: 12px;
            font-weight: 750;
          }

          .hg-booking-field > label svg {
            color: #77caff;
          }

          .hg-booking-field input:not([type="file"]),
          .hg-booking-field textarea {
            width: 100%;
            min-width: 0;
            box-sizing: border-box;
            padding: 13px 15px;
            outline: none;
            border: 1px solid rgba(148,186,225,0.17);
            border-radius: 12px;
            color: #f4f8ff;
            background: rgba(4,15,32,0.55);
            font-family: inherit;
            font-size: 13px;
            transition: border-color 0.22s, box-shadow 0.22s, background 0.22s;
          }

          .hg-booking-field textarea {
            min-height: 105px;
            resize: vertical;
            line-height: 1.6;
          }

          .hg-booking-field input::placeholder,
          .hg-booking-field textarea::placeholder {
            color: #7189a7;
          }

          .hg-booking-field input:focus,
          .hg-booking-field textarea:focus {
            border-color: #51aaff;
            background: rgba(8,27,52,0.9);
            box-shadow: 0 0 0 3px rgba(53,145,255,0.12),
                        0 0 20px rgba(53,145,255,0.08);
          }

          .hg-booking-field input:disabled,
          .hg-booking-field textarea:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .hg-booking-field input[type="date"],
          .hg-booking-field input[type="time"] {
            color-scheme: dark;
          }

          .hg-field-hint {
            display: block;
            margin-top: 7px;
            color: #7895b6;
            font-size: 10px;
            text-align: right;
          }

          .hg-upload-area {
            min-height: 78px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 13px;
            padding: 15px;
            border: 1px dashed rgba(102,183,255,0.43);
            border-radius: 14px;
            color: #82d1ff;
            background: rgba(40,120,220,0.07);
            cursor: pointer;
            transition: 0.25s ease;
          }

          .hg-upload-area:hover {
            border-color: #78caff;
            background: rgba(45,135,240,0.15);
            box-shadow: 0 0 22px rgba(45,135,240,0.09);
          }

          .hg-upload-area span {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 5px;
          }

          .hg-upload-area strong {
            color: #e9f5ff;
            font-size: 12px;
          }

          .hg-upload-area small {
            color: #8ba9c9;
            font-size: 10px;
          }

          .hg-photo-list {
            display: grid;
            gap: 8px;
            margin-top: 11px;
          }

          .hg-photo-item {
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 0;
            padding: 10px 12px;
            border: 1px solid rgba(255,255,255,0.08);
            border-radius: 10px;
            color: #8fd7ff;
            background: rgba(255,255,255,0.035);
          }

          .hg-photo-item span {
            flex: 1;
            min-width: 0;
            overflow: hidden;
            color: #c9dced;
            font-size: 11px;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .hg-photo-item button {
            width: 30px;
            height: 30px;
            display: grid;
            place-items: center;
            border: 0;
            border-radius: 8px;
            color: #ff9eaa;
            background: rgba(255,80,100,0.09);
            cursor: pointer;
          }

          .hg-photo-item button:hover {
            background: rgba(255,80,100,0.2);
          }

          .hg-booking-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 16px;
          }

          .hg-booking-grid .hg-booking-field {
            min-width: 0;
          }

          .hg-booking-total {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 15px;
            padding: 17px 19px;
            margin: 3px 0 18px;
            border: 1px solid rgba(77,176,255,0.28);
            border-radius: 15px;
            background: linear-gradient(
              110deg,
              rgba(30,112,215,0.18),
              rgba(40,165,220,0.08)
            );
          }

          .hg-booking-total span {
            display: block;
            color: #e7f4ff;
            font-size: 13px;
            font-weight: 800;
          }

          .hg-booking-total small {
            display: block;
            margin-top: 5px;
            color: #8caacb;
            font-size: 10px;
          }

          .hg-booking-total strong {
            color: #80e0ff;
            font-size: 23px;
            font-weight: 900;
            white-space: nowrap;
            text-shadow: 0 0 18px rgba(77,190,255,0.22);
          }

          .hg-booking-error {
            display: flex;
            align-items: flex-start;
            gap: 9px;
            padding: 12px 14px;
            margin-bottom: 15px;
            border: 1px solid rgba(255,102,119,0.25);
            border-radius: 11px;
            color: #ffb4bd;
            background: rgba(210,55,75,0.10);
            font-size: 12px;
            line-height: 1.5;
          }

          .hg-booking-error svg {
            flex-shrink: 0;
            margin-top: 1px;
          }

          .hg-booking-submit {
            position: relative;
            width: 100%;
            min-height: 53px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            overflow: hidden;
            border: 1px solid rgba(148,211,255,0.3);
            border-radius: 13px;
            color: #ffffff;
            background: linear-gradient(105deg, #087fc9, #2868e5 55%, #4058db);
            box-shadow: 0 9px 27px rgba(22,107,222,0.25);
            font-size: 12px;
            font-weight: 900;
            letter-spacing: 0.8px;
            cursor: pointer;
            transition: box-shadow 0.25s, filter 0.25s;
          }

          .hg-booking-submit:hover:not(:disabled) {
            box-shadow: 0 12px 35px rgba(35,132,255,0.38);
            filter: brightness(1.12);
          }

          .hg-booking-submit:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .hg-booking-note {
            display: flex;
            align-items: flex-start;
            justify-content: center;
            gap: 8px;
            margin: 14px 0 0;
            color: #8ca9c9;
            font-size: 10px;
            line-height: 1.6;
            text-align: center;
          }

          .hg-booking-note svg {
            flex-shrink: 0;
            color: #72d6bd;
          }

          .hg-booking-success {
            flex: 1;
            min-height: 300px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            overflow-y: auto;
            padding: 35px 30px;
            text-align: center;
          }

          .hg-booking-success-icon {
            width: 86px;
            height: 86px;
            display: grid;
            place-items: center;
            margin-bottom: 22px;
            border: 1px solid rgba(85,223,176,0.35);
            border-radius: 50%;
            color: #55dfb0;
            background: rgba(49,197,151,0.10);
            box-shadow: 0 0 35px rgba(49,197,151,0.15);
          }

          .hg-booking-success h2 {
            margin: 0 0 12px;
            color: #f2f8ff;
            font-size: 24px;
          }

          .hg-booking-success p {
            max-width: 480px;
            margin: 0;
            color: #a9c2df;
            font-size: 13px;
            line-height: 1.8;
          }

          .hg-booking-code {
            margin-top: 17px !important;
            color: #80dfff !important;
            font-weight: 800;
          }

          .hg-booking-success .hg-booking-submit {
            max-width: 300px;
            margin-top: 25px;
          }

          @media (max-width: 600px) {
            .hg-booking-overlay {
              align-items: center;
              padding: 10px;
            }

            .hg-booking-modal {
              width: 100%;
              max-height: 94dvh;
              border-radius: 20px;
            }

            .hg-booking-header {
              padding: 20px 17px 17px;
            }

            .hg-booking-header h2 {
              font-size: 23px;
            }

            .hg-booking-header p {
              max-width: 270px;
              font-size: 11px;
            }

            .hg-booking-eyebrow {
              font-size: 9px;
              letter-spacing: 1px;
            }

            .hg-booking-close {
              width: 37px;
              height: 37px;
            }

            .hg-booking-form {
              padding: 17px 16px 22px;
            }

            .hg-booking-grid {
              grid-template-columns: 1fr;
              gap: 0;
            }

            .hg-selected-service {
              padding: 12px;
            }

            .hg-booking-total {
              padding: 14px;
            }

            .hg-booking-total strong {
              font-size: 20px;
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .hg-booking-modal::before,
            .hg-booking-form > * {
              animation: none !important;
            }
          }
        `}</style>

        <motion.div
          className="hg-booking-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hg-booking-title"
          initial={{
            opacity: 0,
            y: 65,
            scale: 0.84,
            rotateX: 9,
            filter: "blur(12px)",
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            rotateX: 0,
            filter: "blur(0px)",
          }}
          exit={{
            opacity: 0,
            y: 35,
            scale: 0.92,
            filter: "blur(8px)",
          }}
          transition={{
            type: "spring",
            stiffness: 210,
            damping: 23,
            mass: 0.85,
          }}
          onMouseDown={(event) => event.stopPropagation()}
        >
          <div className="hg-booking-header">
            <div>
              <span className="hg-booking-eyebrow">
                <Sparkles size={14} />
                HOMEGENIX SERVICE REQUEST
              </span>

              <h2 id="hg-booking-title">
                {successBooking ? "Booking Confirmed" : "Book a Service"}
              </h2>

              <p>
                {successBooking
                  ? "Your service request has been submitted."
                  : "Tell us what you need. We'll help you find the right expert."}
              </p>
            </div>

            <button
              type="button"
              className="hg-booking-close"
              onClick={closeModal}
              disabled={submitting}
              aria-label="Close booking"
            >
              <X size={20} />
            </button>
          </div>

          {/* SUCCESS MESSAGE */}

          {successBooking ? (
            <motion.div
              className="hg-booking-success"
              role="status"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <div className="hg-booking-success-icon">
                <CheckCircle2 size={48} />
              </div>

              <h2>Booking Submitted Successfully!</h2>

              <p>
                Your booking request has been sent directly to{" "}
                <strong>
                  {successBooking.booking?.worker?.name ||
                    successBooking.booking?.workerName ||
                    service?.workerName ||
                    "your selected professional"}
                </strong>
                . You will receive a notification when the worker responds.
              </p>

              {successBooking.booking?.bookingCode && (
                <p className="hg-booking-code">
                  Booking ID: {successBooking.booking.bookingCode}
                </p>
              )}

              <button
                type="button"
                className="hg-booking-submit"
                onClick={onClose}
              >
                <CheckCircle2 size={17} />
                DONE
              </button>
            </motion.div>
          ) : (
            <form
              className="hg-booking-form"
              onSubmit={handleSubmit}
            >
              <div className="hg-selected-service">
                <div className="hg-selected-service-icon">
                  <CheckCircle2 size={22} />
                </div>

                <div>
                  <span>SELECTED SERVICE</span>
                  <strong>{serviceName}</strong>
                </div>
              </div>

              <div className="hg-booking-field">
                <label htmlFor="hg-booking-problem">
                  Describe your problem
                </label>

                <textarea
                  id="hg-booking-problem"
                  value={problem}
                  onChange={updateField(setProblem)}
                  placeholder="Explain what needs to be repaired or serviced..."
                  rows={4}
                  maxLength={1000}
                  required
                  disabled={submitting}
                />

                <span className="hg-field-hint">
                  Minimum 10 characters · {problem.length}/1000
                </span>
              </div>

              <div className="hg-booking-field">
                <label>Problem photos (required) *</label>

                <label className="hg-upload-area">
                  <ImagePlus size={25} />

                  <span>
                    <strong>Choose photos</strong>
                    <small>
                      Upload at least 1 photo · Up to 5 images · Maximum 5 MB each
                    </small>
                  </span>

                  <Upload size={19} />

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    hidden
                    disabled={submitting || photos.length >= 5}
                    onChange={handlePhotos}
                  />
                </label>

                {photos.length > 0 && (
                  <div className="hg-photo-list">
                    {photos.map((photo, index) => (
                      <div
                        className="hg-photo-item"
                        key={`${photo.name}-${photo.lastModified}-${index}`}
                      >
                        <ImagePlus size={16} />
                        <span>{photo.name}</span>

                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => removePhoto(index)}
                          aria-label={`Remove ${photo.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="hg-booking-field">
                <label htmlFor="hg-booking-location">
                  <MapPin size={16} />
                  Service location
                </label>

                <input
                  id="hg-booking-location"
                  type="text"
                  value={location}
                  onChange={updateField(setLocation)}
                  placeholder="Enter your complete address"
                  maxLength={250}
                  required
                  disabled={submitting}
                />
              </div>

              <div className="hg-booking-grid">
                <div className="hg-booking-field">
                  <label htmlFor="hg-booking-date">
                    <CalendarDays size={16} />
                    Preferred date
                  </label>

                  <input
                    id="hg-booking-date"
                    type="date"
                    min={minDate}
                    value={date}
                    disabled={submitting}
                    onChange={updateField(setDate)}
                  />
                </div>

                <div className="hg-booking-field">
                  <label htmlFor="hg-booking-time">
                    <Clock size={16} />
                    Preferred time
                  </label>

                  <input
                    id="hg-booking-time"
                    type="time"
                    value={time}
                    disabled={submitting}
                    onChange={updateField(setTime)}
                  />
                </div>
              </div>

              <div className="hg-booking-grid">
                <div className="hg-booking-field">
                  <label htmlFor="hg-booking-amount">
                    <IndianRupee size={16} />
                    Offered amount
                  </label>

                  <input
                    id="hg-booking-amount"
                    type="number"
                    min="1"
                    max="10000000"
                    step="1"
                    value={amount}
                    disabled={submitting}
                    onChange={updateField(setAmount)}
                    placeholder="e.g. 500"
                    required
                  />
                </div>

                <div className="hg-booking-field">
                  <label htmlFor="hg-booking-tip">
                    <IndianRupee size={16} />
                    Optional tip
                  </label>

                  <input
                    id="hg-booking-tip"
                    type="number"
                    min="0"
                    max="10000000"
                    step="1"
                    value={tip}
                    disabled={submitting}
                    onChange={updateField(setTip)}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="hg-booking-total">
                <div>
                  <span>Total offered amount</span>
                  <small>Service amount + optional tip</small>
                </div>

                <strong>
                  ₹{totalAmount.toLocaleString("en-IN")}
                </strong>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    className="hg-booking-error"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                  >
                    <AlertCircle size={17} />
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                className="hg-booking-submit"
                disabled={submitting}
                whileHover={!submitting ? { scale: 1.015 } : {}}
                whileTap={!submitting ? { scale: 0.98 } : {}}
              >
                {submitting ? (
                  <>
                    <Zap size={17} />
                    SENDING REQUEST...
                  </>
                ) : (
                  <>
                    <Send size={17} />
                    SEND BOOKING REQUEST
                  </>
                )}
              </motion.button>

              <p className="hg-booking-note">
                <ShieldCheck size={15} />
                Your request will be sent only to the professional you selected.
                Other workers cannot see your booking.
              </p>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}