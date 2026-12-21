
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
    const handleEscape = (event) => {
      if (event.key === "Escape") closeModal();
    };

    window.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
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
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setError("");

    if (problem.trim().length < 10) {
      setError("Please describe your problem in at least 10 characters.");
      return;
    }

    if (location.trim().length < 5) {
      setError("Please enter a complete service location.");
      return;
    }

    if (!Number.isFinite(offeredAmount) || offeredAmount <= 0 || offeredAmount > 10000000) {
      setError("Enter a valid offered amount between ₹1 and ₹1 crore.");
      return;
    }

    if (!Number.isFinite(extraTip) || extraTip < 0 || extraTip > 10000000) {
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
      await onSubmit({
        service: serviceName,
        problem: problem.trim(),
        location: location.trim(),
        amount: offeredAmount,
        tip: extraTip,
        date,
        time,
        photos,
      });

      onClose?.();
    } catch (err) {
      setError(
        err?.message || "Unable to send your booking. Please try again."
      );
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="hg-booking-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}
      >
        <motion.div
          className="hg-booking-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hg-booking-title"
          initial={{ opacity: 0, y: 45, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 180, damping: 23 }}
        >
          <div className="hg-booking-header">
            <div>
              <span className="hg-booking-eyebrow">
                <Sparkles size={14} />
                HOMEGENIX SERVICE REQUEST
              </span>

              <h2 id="hg-booking-title">Book a Service</h2>

              <p>
                Tell us what you need. We'll help you find the right expert.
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

          <form className="hg-booking-form" onSubmit={handleSubmit}>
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
              <label>Problem photos (optional)</label>

              <label className="hg-upload-area">
                <ImagePlus size={25} />

                <span>
                  <strong>Choose photos</strong>
                  <small>Up to 5 images · Maximum 5 MB each</small>
                </span>

                <Upload size={19} />

                <input
                  type="file"
                  accept="image/*"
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

              <strong>₹{totalAmount.toLocaleString("en-IN")}</strong>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  className="hg-booking-error"
                  initial={{ opacity: 0, y: -5 }}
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
                "SENDING REQUEST..."
              ) : (
                <>
                  <Send size={17} />
                  SEND BOOKING REQUEST
                </>
              )}
            </motion.button>

            <p className="hg-booking-note">
              <ShieldCheck size={15} />
              Your request will be sent to matching available workers.
              The first eligible worker to accept gets the booking.
            </p>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
