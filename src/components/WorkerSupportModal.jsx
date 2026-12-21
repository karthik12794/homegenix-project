
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Headset, Send, CheckCircle, MessageSquare, AlertCircle } from "lucide-react";

const categories = [
  "New job request issue",
  "Customer not responding",
  "Incorrect job location or details",
  "Payment or tip issue",
  "Customer cancellation issue",
  "Authorization or approval delay",
  "Profile or availability issue",
  "App or technical problem",
  "Customer behaviour or safety concern",
  "Other",
];

export default function WorkerSupportModal({ onClose }) {
  const [category, setCategory] = useState(categories[0]);
  const [priority, setPriority] = useState("Normal");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!subject.trim() || message.trim().length < 10) {
      setError("Enter a subject and a message with at least 10 characters.");
      return;
    }

    const supportEmail = "kandimallakarthik4@gmail.com";
    const emailSubject = encodeURIComponent(`[HOMEGENIX Worker Support] ${subject}`);
    const emailBody = encodeURIComponent(
      `Worker Support Request\n\nCategory: ${category}\nPriority: ${priority}\nSubject: ${subject}\n\nMessage:\n${message}`
    );

    setSubmitted(true);

    window.location.href =
      `mailto:${supportEmail}?subject=${emailSubject}&body=${emailBody}`;
  };

  return (
    <AnimatePresence>
      <motion.div
        className="worker-support-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          className="worker-support-modal"
          initial={{ opacity: 0, y: 35, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 25, scale: 0.97 }}
          transition={{ duration: 0.25 }}
        >
          <div className="worker-support-header">
            <div className="worker-support-heading-icon">
              <Headset size={25} />
            </div>

            <div>
              <span>HOMEGENIX ASSISTANCE</span>
              <h2>Worker Help & Support</h2>
              <p>Tell us what issue you are facing. We're here to help.</p>
            </div>

            <button type="button" onClick={onClose} aria-label="Close support">
              <X size={20} />
            </button>
          </div>

          {submitted ? (
            <div className="worker-support-success">
              <div><CheckCircle size={38} /></div>
              <h3>Your message is ready</h3>
              <p>
                Your email application should open with your support
                message. Send the email there to submit your request.
              </p>
              <button type="button" onClick={onClose}>Close</button>
            </div>
          ) : (
            <form className="worker-support-form" onSubmit={handleSubmit}>
              <div className="worker-support-info">
                <MessageSquare size={17} />
                <span>
                  Describe the problem clearly so the support team can
                  understand and assist you.
                </span>
              </div>

              <label>
                Issue category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {categories.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label>
                Priority
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option>Normal</option>
                  <option>High</option>
                  <option>Urgent</option>
                </select>
              </label>

              <label>
                Subject
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Briefly describe your issue"
                  maxLength={100}
                />
              </label>

              <label>
                Your message
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Explain the problem you are facing..."
                  rows={5}
                  maxLength={1500}
                />
                <small>{message.length}/1500 characters</small>
              </label>

              {error && (
                <div className="worker-support-error">
                  <AlertCircle size={15} />
                  {error}
                </div>
              )}

              <div className="worker-support-actions">
                <button type="button" className="worker-support-cancel" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="worker-support-submit">
                  <Send size={16} />
                  Send Message
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </motion.div>

      <style>{`
        .worker-support-overlay {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: grid;
          place-items: center;
          padding: 18px;
          background: rgba(3, 9, 20, .78);
          backdrop-filter: blur(9px);
        }

        .worker-support-modal {
          width: 100%;
          max-width: 560px;
          max-height: 92vh;
          overflow-y: auto;
          border: 1px solid rgba(130, 190, 255, .24);
          border-radius: 22px;
          background: linear-gradient(145deg, #142b49, #0b172a);
          box-shadow: 0 25px 90px rgba(0,0,0,.5);
          color: #edf6ff;
        }

        .worker-support-header {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 23px;
          border-bottom: 1px solid rgba(145,190,240,.13);
        }

        .worker-support-heading-icon {
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 14px;
          background: rgba(83,159,239,.17);
          color: #9bd4ff;
        }

        .worker-support-header > div:nth-child(2) {
          flex: 1;
          min-width: 0;
        }

        .worker-support-header span {
          color: #86caff;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.6px;
        }

        .worker-support-header h2 {
          margin: 5px 0;
          font-size: 21px;
        }

        .worker-support-header p {
          margin: 0;
          color: #9bb1cc;
          font-size: 11px;
          line-height: 1.6;
        }

        .worker-support-header > button {
          border: 0;
          background: transparent;
          color: #a9bfd8;
          cursor: pointer;
        }

        .worker-support-form {
          display: grid;
          gap: 15px;
          padding: 22px;
        }

        .worker-support-info {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px;
          border: 1px solid rgba(105,177,245,.17);
          border-radius: 11px;
          background: rgba(65,130,195,.1);
          color: #b6d8f8;
          font-size: 11px;
          line-height: 1.6;
        }

        .worker-support-info svg {
          flex-shrink: 0;
          color: #85c9ff;
        }

        .worker-support-form label {
          display: grid;
          gap: 8px;
          color: #c9def5;
          font-size: 11px;
          font-weight: 750;
        }

        .worker-support-form input,
        .worker-support-form select,
        .worker-support-form textarea {
          width: 100%;
          min-width: 0;
          padding: 12px 13px;
          border: 1px solid rgba(132,177,224,.2);
          border-radius: 10px;
          outline: none;
          background: #0b1b30;
          color: #edf6ff;
          font: inherit;
          font-size: 12px;
        }

        .worker-support-form select option {
          background: #10223a;
        }

        .worker-support-form input:focus,
        .worker-support-form select:focus,
        .worker-support-form textarea:focus {
          border-color: #70baff;
          box-shadow: 0 0 0 3px rgba(93,166,237,.1);
        }

        .worker-support-form textarea {
          resize: vertical;
          min-height: 115px;
        }

        .worker-support-form small {
          color: #819bb8;
          text-align: right;
          font-size: 10px;
          font-weight: 400;
        }

        .worker-support-error {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #ff9da9;
          font-size: 11px;
        }

        .worker-support-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          padding-top: 5px;
        }

        .worker-support-actions button,
        .worker-support-success button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 42px;
          padding: 11px 17px;
          border-radius: 10px;
          font-size: 11px;
          font-weight: 850;
          cursor: pointer;
        }

        .worker-support-cancel {
          border: 1px solid rgba(140,180,225,.2);
          background: rgba(255,255,255,.04);
          color: #c5d9ef;
        }

        .worker-support-submit,
        .worker-support-success button {
          border: 0;
          background: linear-gradient(110deg,#b2e2ff,#68b3ff);
          color: #07182d;
        }

        .worker-support-success {
          padding: 45px 25px;
          text-align: center;
        }

        .worker-support-success > div {
          color: #6fe0bd;
        }

        .worker-support-success h3 {
          margin: 15px 0 8px;
          font-size: 20px;
        }

        .worker-support-success p {
          max-width: 370px;
          margin: 0 auto 20px;
          color: #a6bbd4;
          font-size: 12px;
          line-height: 1.8;
        }

        @media (max-width: 520px) {
          .worker-support-modal { max-height: 95vh; }
          .worker-support-header,
          .worker-support-form { padding: 17px; }
          .worker-support-header h2 { font-size: 18px; }
          .worker-support-actions { flex-direction: column-reverse; }
          .worker-support-actions button { width: 100%; }
        }
      `}</style>
    </AnimatePresence>
  );
}
