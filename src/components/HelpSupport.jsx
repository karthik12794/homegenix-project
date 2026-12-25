import "./HelpSupport.css";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Headset,
  Send,
  Paperclip,
  Image as ImageIcon,
  MessageSquare,
  ArrowLeft,
  Clock,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import { useApp } from "../context/AppContext";

const MAX_PHOTOS = 3;
const MAX_SIZE = 50 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const statusLabels = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

export default function HelpSupport({
  isOpen,
  onClose,
  role = "user",
}) {
  const {
    user,
    createSupportTicket,
    refreshSupportTickets,
    sendSupportMessage,
  } = useApp();

  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [photos, setPhotos] = useState([]);

  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fileInputRef = useRef(null);
  const messageEndRef = useRef(null);

  // Load only this account type's queries.
  const loadTickets = async () => {
    setLoading(true);
    setError("");

    try {
      const result = await refreshSupportTickets();

      const filtered = (result || []).filter(
        (ticket) => ticket.owner_role === role
      );

      setTickets(filtered);

      return filtered;
    } catch (err) {
      console.error("Support loading failed:", err);
      setError("Unable to load your support queries.");
      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !user?.id) return;

    setSelectedTicket(null);
    setError("");
    setSuccess("");

    loadTickets();
  }, [isOpen, user?.id, role]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [selectedTicket?.messages, sending]);

  // Photo validation.
  const handlePhotoSelection = (event) => {
    const selected = Array.from(event.target.files || []);

    setError("");
    setSuccess("");

    if (photos.length + selected.length > MAX_PHOTOS) {
      setError("You can attach a maximum of 3 photos.");
      event.target.value = "";
      return;
    }

    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError("Only JPEG, PNG and WebP images are allowed.");
        event.target.value = "";
        return;
      }

      if (file.size > MAX_SIZE) {
        setError(`${file.name} exceeds the 50 KB limit.`);
        event.target.value = "";
        return;
      }
    }

    setPhotos((previous) => [...previous, ...selected]);
    event.target.value = "";
  };

  const removePhoto = (index) => {
    setPhotos((previous) =>
      previous.filter((_, photoIndex) => photoIndex !== index)
    );
  };

  const resetComposer = () => {
    setMessage("");
    setSubject("");
    setPhotos([]);
    setError("");
    setSuccess("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Open new query form.
  const openNewQuery = () => {
    resetComposer();
    setSelectedTicket({ isNew: true });
  };

  // Submit a new customer or worker query.
  const handleCreateTicket = async (event) => {
    event.preventDefault();

    if (!subject.trim() || !message.trim()) {
      setError("Please enter a subject and message.");
      return;
    }

    setSending(true);
    setError("");
    setSuccess("");

    try {
      const result = await createSupportTicket(
        subject,
        message,
        photos,
        role
      );

      if (!result.success) {
        setError(result.message);
        return;
      }

      const createdTicketId = result.ticket?.id;

      resetComposer();

      const updatedTickets = await loadTickets();

      const createdTicket = updatedTickets.find(
        (ticket) => ticket.id === createdTicketId
      );

      setSelectedTicket(createdTicket || null);
      setSuccess("Your support query has been submitted.");
    } catch (err) {
      console.error("Support submission failed:", err);
      setError("Unable to submit your support query.");
    } finally {
      setSending(false);
    }
  };

  // Send another message in an existing conversation.
  const handleSendReply = async (event) => {
    event.preventDefault();

    if (!selectedTicket?.id || !message.trim()) {
      setError("Please enter a message.");
      return;
    }

    setSending(true);
    setError("");
    setSuccess("");

    try {
      const result = await sendSupportMessage(
        selectedTicket.id,
        message,
        photos,
        role
      );

      if (!result.success) {
        setError(result.message);
        return;
      }

      setMessage("");
      setPhotos([]);

      const updatedTickets = await loadTickets();

      const updatedTicket = updatedTickets.find(
        (ticket) => ticket.id === selectedTicket.id
      );

      setSelectedTicket(updatedTicket || null);
      setSuccess("Message sent successfully.");
    } catch (err) {
      console.error("Support reply failed:", err);
      setError("Unable to send your message.");
    } finally {
      setSending(false);
    }
  };

  const openTicket = (ticket) => {
    setSelectedTicket(ticket);
    setError("");
    setSuccess("");
    resetComposer();
  };

  const attachmentUrl = (attachment) =>
    attachment?.url || "";

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="hg-support-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="hg-support-modal"
          initial={{ opacity: 0, y: 35, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 25, scale: 0.96 }}
          transition={{ duration: 0.28 }}
          onClick={(event) => event.stopPropagation()}
        >
          {/* Header */}
          <header className="hg-support-header">
            <div className="hg-support-heading">
              <div className="hg-support-icon">
                <Headset size={23} />
              </div>

              <div>
                <h2>Help & Support</h2>
                <p>
                  {role === "worker"
                    ? "Worker support assistance"
                    : "Customer support assistance"}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="hg-support-close"
              onClick={onClose}
              aria-label="Close support"
            >
              <X size={21} />
            </button>
          </header>

          <div className="hg-support-content">

            {/* NEW QUERY FORM */}
            {selectedTicket?.isNew ? (
              <section className="hg-support-new-ticket">
                <button
                  type="button"
                  className="hg-support-back"
                  onClick={() => {
                    setSelectedTicket(null);
                    resetComposer();
                  }}
                >
                  <ArrowLeft size={16} />
                  Back to queries
                </button>

                <h3>Create a support query</h3>

                <p>
                  Describe your issue and our support team
                  will respond.
                </p>

                <form onSubmit={handleCreateTicket}>
                  <label>Subject</label>

                  <input
                    value={subject}
                    onChange={(event) =>
                      setSubject(event.target.value)
                    }
                    placeholder="What do you need help with?"
                    maxLength={120}
                  />

                  <label>Your message</label>

                  <textarea
                    value={message}
                    onChange={(event) =>
                      setMessage(event.target.value)
                    }
                    placeholder="Explain your issue here..."
                    rows={5}
                  />

                  <PhotoPicker
                    photos={photos}
                    onSelect={handlePhotoSelection}
                    onRemove={removePhoto}
                    inputRef={fileInputRef}
                  />

                  <button
                    type="button"
                    className="hg-support-attach-button"
                    onClick={() =>
                      fileInputRef.current?.click()
                    }
                  >
                    <Paperclip size={17} />
                    Add photos ({photos.length}/{MAX_PHOTOS})
                  </button>

                  <button
                    type="submit"
                    className="hg-support-send-button hg-support-submit"
                    disabled={sending}
                  >
                    {sending ? (
                      <LoaderCircle
                        className="hg-support-spin"
                        size={17}
                      />
                    ) : (
                      <Send size={17} />
                    )}

                    Submit query
                  </button>
                </form>
              </section>

            ) : selectedTicket ? (

              /* EXISTING CONVERSATION */
              <section className="hg-support-conversation">
                <button
                  type="button"
                  className="hg-support-back"
                  onClick={() => {
                    setSelectedTicket(null);
                    resetComposer();
                  }}
                >
                  <ArrowLeft size={16} />
                  All queries
                </button>

                <div className="hg-support-ticket-heading">
                  <div>
                    <h3>{selectedTicket.subject}</h3>

                    <span>
                      Reference:{" "}
                      {selectedTicket.id
                        .slice(0, 8)
                        .toUpperCase()}
                    </span>
                  </div>

                  <span
                    className={`hg-support-status ${selectedTicket.status}`}
                  >
                    {statusLabels[selectedTicket.status] ||
                      selectedTicket.status}
                  </span>
                </div>

                <div className="hg-support-messages">
                  {(selectedTicket.messages || []).map((item) => (
                    <div
                      key={item.id}
                      className={`hg-support-message ${
                        item.sender_role === "admin"
                          ? "admin-message"
                          : "owner-message"
                      }`}
                    >
                      <div className="hg-support-message-label">
                        {item.sender_role === "admin"
                          ? "HOMEGENIX Support"
                          : "You"}
                      </div>

                      <p>{item.message}</p>

                      {item.attachments?.length > 0 && (
                        <div className="hg-support-attachments">
                          {item.attachments.map(
                            (attachment, index) => (
                              <a
                                key={`${item.id}-${index}`}
                                href={
                                  attachmentUrl(attachment) ||
                                  undefined
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="hg-support-attachment"
                              >
                                {attachmentUrl(attachment) ? (
                                  <img
                                    src={attachmentUrl(attachment)}
                                    alt={
                                      attachment.name ||
                                      "Support attachment"
                                    }
                                  />
                                ) : (
                                  <ImageIcon size={20} />
                                )}
                              </a>
                            )
                          )}
                        </div>
                      )}

                      <time>
                        {new Date(
                          item.created_at
                        ).toLocaleString()}
                      </time>
                    </div>
                  ))}

                  <div ref={messageEndRef} />
                </div>

                {selectedTicket.status !== "closed" &&
                  selectedTicket.status !== "resolved" && (
                    <form
                      className="hg-support-compose"
                      onSubmit={handleSendReply}
                    >
                      <textarea
                        value={message}
                        onChange={(event) =>
                          setMessage(event.target.value)
                        }
                        placeholder="Write your message..."
                        rows={3}
                      />

                      <PhotoPicker
                        photos={photos}
                        onSelect={handlePhotoSelection}
                        onRemove={removePhoto}
                        inputRef={fileInputRef}
                      />

                      <div className="hg-support-compose-footer">
                        <button
                          type="button"
                          className="hg-support-attach-button"
                          onClick={() =>
                            fileInputRef.current?.click()
                          }
                        >
                          <Paperclip size={17} />
                          Add photos
                        </button>

                        <button
                          type="submit"
                          className="hg-support-send-button"
                          disabled={sending}
                        >
                          {sending ? (
                            <LoaderCircle
                              className="hg-support-spin"
                              size={17}
                            />
                          ) : (
                            <Send size={17} />
                          )}

                          Send
                        </button>
                      </div>
                    </form>
                  )}

                {(selectedTicket.status === "closed" ||
                  selectedTicket.status === "resolved") && (
                  <p className="hg-support-closed-note">
                    This query is {selectedTicket.status}.
                    You cannot send another message in this
                    conversation.
                  </p>
                )}
              </section>

            ) : (

              /* QUERY LIST */
              <section className="hg-support-list-view">
                <div className="hg-support-intro">
                  <div>
                    <h3>Your support queries</h3>

                    <p>
                      View your previous conversations or
                      create a new query.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="hg-support-new-button"
                    onClick={openNewQuery}
                  >
                    <MessageSquare size={16} />
                    New query
                  </button>
                </div>

                {loading ? (
                  <div className="hg-support-loading">
                    <LoaderCircle
                      className="hg-support-spin"
                      size={25}
                    />
                    Loading your queries...
                  </div>
                ) : tickets.length === 0 ? (
                  <div className="hg-support-empty">
                    <div className="hg-support-empty-icon">
                      <MessageSquare size={27} />
                    </div>

                    <h3>No support queries yet</h3>

                    <p>
                      Your submitted queries will appear here.
                    </p>

                    <button
                      type="button"
                      className="hg-support-new-button"
                      onClick={openNewQuery}
                    >
                      Create your first query
                    </button>
                  </div>
                ) : (
                  <div className="hg-support-ticket-list">
                    {tickets.map((ticket) => (
                      <button
                        type="button"
                        key={ticket.id}
                        className="hg-support-ticket-item"
                        onClick={() => openTicket(ticket)}
                      >
                        <div className="hg-support-ticket-item-icon">
                          <MessageSquare size={19} />
                        </div>

                        <div className="hg-support-ticket-item-info">
                          <strong>{ticket.subject}</strong>

                          <span>
                            <Clock size={13} />
                            {new Date(
                              ticket.created_at
                            ).toLocaleDateString()}
                          </span>
                        </div>

                        <span
                          className={`hg-support-status ${ticket.status}`}
                        >
                          {statusLabels[ticket.status] ||
                            ticket.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* ERROR AND SUCCESS MESSAGES */}
            {error && (
              <div className="hg-support-alert error">
                {error}
              </div>
            )}

            {success && (
              <div className="hg-support-alert success">
                <CheckCircle2 size={17} />
                {success}
              </div>
            )}
          </div>

          <footer className="hg-support-footer">
            <span>HOMEGENIX Support</span>
            <span>Secure support conversations</span>
          </footer>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// PHOTO PICKER
function PhotoPicker({
  photos,
  onSelect,
  onRemove,
  inputRef,
}) {
  return (
    <div className="hg-support-photo-picker">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={onSelect}
      />

      {photos.length > 0 && (
        <div className="hg-support-photo-list">
          {photos.map((photo, index) => (
            <div
              className="hg-support-photo-preview"
              key={`${photo.name}-${index}`}
            >
              <img
                src={URL.createObjectURL(photo)}
                alt={photo.name}
              />

              <button
                type="button"
                onClick={() => onRemove(index)}
                aria-label="Remove photo"
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      <small>
        JPEG, PNG or WebP · Maximum 3 photos · 50 KB each
      </small>
    </div>
  );
}
