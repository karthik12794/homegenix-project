
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Star, Send, Sparkles, CheckCircle } from "lucide-react";

export default function ReviewModal({
  workerName,
  onClose,
  onSubmit,
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const ratingMessages = {
    1: "We're sorry. How can we improve?",
    2: "Not quite what you expected?",
    3: "Thanks! There's room to improve.",
    4: "Great! We're glad you enjoyed it.",
    5: "Excellent! We're happy you loved it!",
  };

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !submitting) {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [onClose, submitting]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    if (!comment.trim()) {
      setError("Please write a few words about your experience.");
      return;
    }

    if (comment.trim().length < 5) {
      setError("Please write at least 5 characters.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      await onSubmit?.({
        rating,
        comment: comment.trim(),
        workerName,
      });

      onClose?.();
    } catch {
      setError("Unable to submit your review. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="hg-review-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (
            event.target === event.currentTarget &&
            !submitting
          ) {
            onClose?.();
          }
        }}
      >
        <motion.div
          className="hg-review-modal"
          initial={{ opacity: 0, y: 35, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 25, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 180, damping: 22 }}
        >
          <button
            type="button"
            className="hg-review-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close review"
          >
            <X size={20} />
          </button>

          <div className="hg-review-heading">
            <motion.div
              className="hg-review-icon"
              animate={{ rotate: [0, 8, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <Sparkles size={27} />
            </motion.div>

            <span>YOUR FEEDBACK MATTERS</span>
            <h2>Share Your Experience</h2>

            <p>
              How was your service with{" "}
              <strong>{workerName || "your professional"}</strong>?
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="hg-review-rating">
              <span>RATE YOUR EXPERIENCE</span>

              <div className="hg-review-stars">
                {[1, 2, 3, 4, 5].map((number) => (
                  <motion.button
                    type="button"
                    key={number}
                    onClick={() => {
                      setRating(number);
                      setError("");
                    }}
                    whileHover={{ scale: 1.2, rotate: -8 }}
                    whileTap={{ scale: 0.85 }}
                    aria-label={`Rate ${number} stars`}
                    aria-pressed={rating === number}
                  >
                    <Star
                      size={35}
                      fill={number <= rating ? "#EAB308" : "none"}
                      color={number <= rating ? "#EAB308" : "#777"}
                    />
                  </motion.button>
                ))}
              </div>

              <motion.div
                key={rating}
                className="hg-review-rating-message"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {ratingMessages[rating]}
              </motion.div>
            </div>

            <div className="hg-review-comment">
              <label htmlFor="hg-review-text">
                WRITE YOUR REVIEW
              </label>

              <textarea
                id="hg-review-text"
                rows={5}
                maxLength={500}
                value={comment}
                onChange={(event) => {
                  setComment(event.target.value);
                  setError("");
                }}
                placeholder="Tell us about the quality, professionalism and overall experience..."
              />

              <div className="hg-review-counter">
                {comment.length}/500 characters
              </div>
            </div>

            {error && (
              <motion.p
                className="hg-review-error"
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              className="hg-review-submit"
              disabled={submitting}
            >
              {submitting ? (
                <>SUBMITTING...</>
              ) : (
                <>
                  <Send size={17} />
                  SUBMIT REVIEW
                </>
              )}
            </button>
          </form>

          <div className="hg-review-footer">
            <CheckCircle size={14} />
            Your feedback helps improve HOMEGENIX.
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
