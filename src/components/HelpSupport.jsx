
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Headset,
  Mail,
  MessageSquareText,
  Send,
  ShieldCheck,
  Clock,
  ArrowLeft,
  CheckCircle2
} from "lucide-react";
import { useApp } from "../context/AppContext";

const SUPPORT_EMAIL = "kandimallakarthik4@gmail.com";

export default function HelpSupport({ onBack }) {
  const { user } = useApp();

  const [form, setForm] = useState({
    subject: "",
    category: "Booking Issue",
    priority: "Normal",
    message: ""
  });

  const [error, setError] = useState("");

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));

    setError("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.subject.trim() || !form.message.trim()) {
      setError("Please enter a subject and describe your issue.");
      return;
    }

    if (form.message.trim().length < 10) {
      setError("Please provide at least 10 characters in your message.");
      return;
    }

    const emailBody = `
HOMEGENIX SUPPORT REQUEST

Customer Name: ${user?.fullName || user?.name || "Not provided"}
Customer Email: ${user?.email || "Not provided"}
Category: ${form.category}
Priority: ${form.priority}

Issue:
${form.message}

Thank you,
HOMEGENIX Customer
    `;

    const mailtoLink =
      `mailto:${SUPPORT_EMAIL}` +
      `?subject=${encodeURIComponent("[HOMEGENIX SUPPORT] " + form.subject)}` +
      `&body=${encodeURIComponent(emailBody)}`;

    window.location.href = mailtoLink;
  };

  return (
    <motion.div
      className="hg-support-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="hg-support-header">
        <div>
          <span className="hg-support-eyebrow">
            CUSTOMER CARE CENTER
          </span>

          <h1>How can we help you?</h1>

          <p>
            We're here to help you with bookings, payments,
            account problems and other service-related questions.
          </p>
        </div>

        <div className="hg-support-icon">
          <Headset size={42} />
        </div>
      </div>

      <div className="hg-support-info-grid">
        <div className="hg-support-info-card">
          <div className="hg-support-card-icon">
            <Mail size={23} />
          </div>
          <h3>Email Support</h3>
          <p>Contact our support team directly.</p>
          <a href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </div>

        <div className="hg-support-info-card">
          <div className="hg-support-card-icon">
            <Clock size={23} />
          </div>
          <h3>Support Hours</h3>
          <p>Send us your issue anytime.</p>
          <strong>24/7 Request Submission</strong>
        </div>

        <div className="hg-support-info-card">
          <div className="hg-support-card-icon">
            <ShieldCheck size={23} />
          </div>
          <h3>Customer Assistance</h3>
          <p>Share your concern with our support team.</p>
          <strong>We're here to help</strong>
        </div>
      </div>

      <div className="hg-support-form-card">
        <div className="hg-support-form-heading">
          <div className="hg-support-form-icon">
            <MessageSquareText size={24} />
          </div>

          <div>
            <h2>Submit a Support Request</h2>
            <p>Tell us what happened. We'll help you find a solution.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="hg-support-field">
            <label htmlFor="support-subject">Subject</label>
            <input
              id="support-subject"
              name="subject"
              value={form.subject}
              onChange={updateField}
              placeholder="Briefly describe your issue"
              maxLength={100}
            />
          </div>

          <div className="hg-support-fields-row">
            <div className="hg-support-field">
              <label htmlFor="support-category">Issue Category</label>
              <select
                id="support-category"
                name="category"
                value={form.category}
                onChange={updateField}
              >
                <option>Booking Issue</option>
                <option>Worker Related Issue</option>
                <option>Payment Issue</option>
                <option>Account or Profile</option>
                <option>Cancellation or Refund</option>
                <option>Technical Problem</option>
                <option>Other</option>
              </select>
            </div>

            <div className="hg-support-field">
              <label htmlFor="support-priority">Priority</label>
              <select
                id="support-priority"
                name="priority"
                value={form.priority}
                onChange={updateField}
              >
                <option>Normal</option>
                <option>Important</option>
                <option>Urgent</option>
              </select>
            </div>
          </div>

          <div className="hg-support-field">
            <label htmlFor="support-message">Describe Your Issue</label>
            <textarea
              id="support-message"
              name="message"
              value={form.message}
              onChange={updateField}
              placeholder="Explain your problem in detail..."
              rows={6}
              maxLength={2000}
            />
            <span className="hg-support-character-count">
              {form.message.length}/2000 characters
            </span>
          </div>

          {error && (
            <p className="hg-support-error">{error}</p>
          )}

          <button type="submit" className="hg-support-submit">
            <Send size={17} />
            Send Support Request
          </button>

          <p className="hg-support-note">
            Your email application will open with the support
            request details ready to send.
          </p>
        </form>
      </div>

      <div className="hg-support-footer">
        <CheckCircle2 size={18} />
        <span>
          HOMEGENIX is committed to providing a better service experience.
        </span>
      </div>
    </motion.div>
  );
}
