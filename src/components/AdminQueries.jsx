import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  Search,
  MessageSquare,
  UserRound,
  BriefcaseBusiness,
  Send,
  Paperclip,
  X,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Image as ImageIcon,
} from "lucide-react";

const SUPPORT_BUCKET = "support-attachments";
const MAX_PHOTOS = 3;
const MAX_PHOTO_SIZE = 50 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleString();
}

function statusLabel(status) {
  return STATUS_OPTIONS.find((item) => item.value === status)?.label || status;
}

function safeFileName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export default function AdminQueries() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [reply, setReply] = useState("");
  const [photos, setPhotos] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [statusSaving, setStatusSaving] = useState(false);

  const selectedTicket = useMemo(
    () => tickets.find((ticket) => ticket.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  // Always derive messages from the latest selected ticket.
  const messages = selectedTicket?.messages || [];

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data: ticketRows, error: ticketError } = await supabase
        .from("support_tickets")
        .select("*")
        .order("updated_at", { ascending: false });

      if (ticketError) throw ticketError;

      const ticketList = ticketRows || [];

      if (ticketList.length === 0) {
        setTickets([]);
        setSelectedTicketId(null);
        return;
      }

      const ticketIds = ticketList.map((ticket) => ticket.id);

      const { data: messageRows, error: messageError } = await supabase
        .from("support_messages")
        .select("*")
        .in("ticket_id", ticketIds)
        .order("created_at", { ascending: true });

      if (messageError) throw messageError;

      const messagesWithUrls = await Promise.all(
        (messageRows || []).map(async (message) => {
          const attachments = await Promise.all(
            (message.attachments || []).map(async (attachment) => {
              if (!attachment?.path) {
                return { ...attachment, url: null };
              }

              const { data, error: urlError } = await supabase.storage
                .from(SUPPORT_BUCKET)
                .createSignedUrl(attachment.path, 60 * 60);

              return {
                ...attachment,
                url: urlError ? null : data?.signedUrl || null,
              };
            })
          );

          return { ...message, attachments };
        })
      );

      const groupedMessages = ticketList.map((ticket) => ({
        ...ticket,
        messages: messagesWithUrls.filter(
          (message) => message.ticket_id === ticket.id
        ),
      }));

      setTickets(groupedMessages);

      // Preserve the selected ticket if it still exists.
      setSelectedTicketId((currentId) => {
        if (
          currentId &&
          groupedMessages.some((ticket) => ticket.id === currentId)
        ) {
          return currentId;
        }

        return null;
      });
    } catch (err) {
      console.error("Admin queries loading error:", err);
      setError(err.message || "Unable to load support queries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  // Clear the composer only when switching conversations.
  useEffect(() => {
    setReply("");
    setPhotos([]);
    setError("");
    setNotice("");
  }, [selectedTicketId]);

  const userTickets = useMemo(
    () => tickets.filter((ticket) => ticket.owner_role === "user"),
    [tickets]
  );

  const workerTickets = useMemo(
    () => tickets.filter((ticket) => ticket.owner_role === "worker"),
    [tickets]
  );

  const filterTickets = (items) => {
    const term = search.trim().toLowerCase();

    if (!term) return items;

    return items.filter((ticket) => {
      const content = [
        ticket.subject,
        ticket.owner_id,
        ticket.status,
        ...(ticket.messages || []).map((message) => message.message),
      ]
        .join(" ")
        .toLowerCase();

      return content.includes(term);
    });
  };

  const handlePhotoChange = (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    event.target.value = "";

    setError("");
    setNotice("");

    if (photos.length + selectedFiles.length > MAX_PHOTOS) {
      setError("You can attach a maximum of 3 photos.");
      return;
    }

    for (const file of selectedFiles) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError("Only JPEG, PNG, and WebP photos are allowed.");
        return;
      }

      if (file.size > MAX_PHOTO_SIZE) {
        setError(`${file.name} exceeds the 50 KB limit.`);
        return;
      }
    }

    setPhotos((current) => [...current, ...selectedFiles]);
  };

  const removePhoto = (index) => {
    setPhotos((current) => current.filter((_, i) => i !== index));
  };

  const sendReply = async () => {
    if (!selectedTicket || sending) return;

    const trimmedMessage = reply.trim();

    if (!trimmedMessage && photos.length === 0) {
      setError("Enter a reply or attach at least one photo.");
      return;
    }

    if (photos.length > MAX_PHOTOS) {
      setError("You can attach a maximum of 3 photos.");
      return;
    }

    for (const file of photos) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError("Only JPEG, PNG, and WebP photos are allowed.");
        return;
      }

      if (file.size > MAX_PHOTO_SIZE) {
        setError(`${file.name} exceeds the 50 KB limit.`);
        return;
      }
    }

    setSending(true);
    setError("");
    setNotice("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Admin session not found. Please sign in again.");
      }

      const messageId = crypto.randomUUID();
      const attachments = [];

      // Upload photos into this ticket's owner/ticket folder.
      for (let index = 0; index < photos.length; index += 1) {
        const file = photos[index];

        const fileName = `${index + 1}-${safeFileName(file.name)}`;

        const path = `${selectedTicket.owner_id}/${selectedTicket.id}/${messageId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from(SUPPORT_BUCKET)
          .upload(path, file, {
            contentType: file.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;

        attachments.push({
          path,
          name: file.name,
          type: file.type,
          size: file.size,
        });
      }

      const { error: insertError } = await supabase
        .from("support_messages")
        .insert({
          id: messageId,
          ticket_id: selectedTicket.id,
          sender_id: user.id,
          sender_role: "admin",
          message: trimmedMessage || "Photo attachment",
          attachments,
        });

      if (insertError) throw insertError;

      // Only move Open tickets to In Progress.
      // Do not overwrite Resolved or Closed statuses automatically.
      if (selectedTicket.status === "open") {
        const { error: statusError } = await supabase
          .from("support_tickets")
          .update({
            status: "in_progress",
            updated_at: new Date().toISOString(),
          })
          .eq("id", selectedTicket.id);

        if (statusError) {
          console.error("Ticket status update failed:", statusError);
        }
      } else {
        const { error: timestampError } = await supabase
          .from("support_tickets")
          .update({
            updated_at: new Date().toISOString(),
          })
          .eq("id", selectedTicket.id);

        if (timestampError) {
          console.error("Ticket timestamp update failed:", timestampError);
        }
      }

      setReply("");
      setPhotos([]);
      setNotice("Reply sent successfully.");

      await loadTickets();
    } catch (err) {
      console.error("Admin reply error:", err);
      setError(err.message || "Unable to send the reply.");
    } finally {
      setSending(false);
    }
  };

  const updateStatus = async (newStatus) => {
    if (!selectedTicket || statusSaving) return;

    setStatusSaving(true);
    setError("");
    setNotice("");

    try {
      const { error: updateError } = await supabase
        .from("support_tickets")
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", selectedTicket.id);

      if (updateError) throw updateError;

      setNotice("Query status updated.");

      await loadTickets();
    } catch (err) {
      console.error("Support status update error:", err);
      setError(err.message || "Unable to update query status.");
    } finally {
      setStatusSaving(false);
    }
  };

  const renderTicketList = (items, role) => {
    const filtered = filterTickets(items);
    const isWorker = role === "worker";

    return (
      <section className="aq-column">
        <div className="aq-column-heading">
          <div className={`aq-heading-icon ${isWorker ? "worker" : "user"}`}>
            {isWorker ? (
              <BriefcaseBusiness size={19} />
            ) : (
              <UserRound size={19} />
            )}
          </div>

          <div>
            <h3>{isWorker ? "Worker Queries" : "User Queries"}</h3>
            <p>{items.length} total queries</p>
          </div>

          <span className="aq-count">{items.length}</span>
        </div>

        <div className="aq-ticket-list">
          {filtered.length === 0 ? (
            <div className="aq-empty-small">
              <MessageSquare size={24} />
              <p>
                {search
                  ? "No matching queries."
                  : "No queries received yet."}
              </p>
            </div>
          ) : (
            filtered.map((ticket) => (
              <button
                type="button"
                key={ticket.id}
                className={`aq-ticket ${
                  selectedTicketId === ticket.id ? "selected" : ""
                }`}
                onClick={() => setSelectedTicketId(ticket.id)}
              >
                <div className="aq-ticket-top">
                  <span className="aq-ticket-subject">
                    {ticket.subject || "Support query"}
                  </span>

                  <span className={`aq-status status-${ticket.status}`}>
                    {statusLabel(ticket.status)}
                  </span>
                </div>

                <span className="aq-ticket-owner">
                  Owner ID: {ticket.owner_id}
                </span>

                <div className="aq-ticket-bottom">
                  <span>
                    <MessageSquare size={13} />
                    {(ticket.messages || []).length} messages
                  </span>

                  <span>
                    {formatDate(ticket.updated_at || ticket.created_at)}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </section>
    );
  };

  return (
    <div className="admin-queries">
      <style>{`
        .admin-queries {
          width: 100%;
          color: #172b4d;
          animation: aqFadeIn .35s ease;
        }

        @keyframes aqFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .aq-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 22px;
        }

        .aq-header h2 {
          margin: 0;
          font-size: 25px;
          font-weight: 800;
          color: #142b4a;
        }

        .aq-header p {
          margin: 6px 0 0;
          color: #71819a;
          font-size: 13px;
        }

        .aq-header-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .aq-search {
          display: flex;
          align-items: center;
          gap: 9px;
          background: #fff;
          border: 1px solid #e2eaf4;
          border-radius: 12px;
          padding: 0 13px;
          min-width: 230px;
          height: 42px;
        }

        .aq-search svg {
          color: #8495ac;
          flex-shrink: 0;
        }

        .aq-search input {
          width: 100%;
          border: 0;
          outline: 0;
          color: #203653;
          background: transparent;
          font-size: 13px;
        }

        .aq-refresh {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          border: 1px solid #dce7f4;
          border-radius: 12px;
          background: #fff;
          color: #2766b1;
          cursor: pointer;
          transition: .2s ease;
        }

        .aq-refresh:hover:not(:disabled) {
          background: #edf5ff;
          transform: rotate(-12deg);
        }

        .aq-refresh:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .aq-columns {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
          align-items: start;
        }

        .aq-column {
          min-width: 0;
          background: #fff;
          border: 1px solid #e5edf6;
          border-radius: 17px;
          overflow: hidden;
          box-shadow: 0 5px 20px rgba(28, 62, 105, .045);
        }

        .aq-column-heading {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 17px;
          border-bottom: 1px solid #edf1f7;
        }

        .aq-heading-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border-radius: 12px;
        }

        .aq-heading-icon.user {
          background: #eaf3ff;
          color: #3479c9;
        }

        .aq-heading-icon.worker {
          background: #e9f8f5;
          color: #168b79;
        }

        .aq-column-heading h3 {
          margin: 0;
          font-size: 15px;
          font-weight: 800;
          color: #1b3455;
        }

        .aq-column-heading p {
          margin: 4px 0 0;
          color: #8997aa;
          font-size: 11px;
        }

        .aq-count {
          margin-left: auto;
          min-width: 27px;
          height: 27px;
          display: grid;
          place-items: center;
          border-radius: 9px;
          background: #f0f5fb;
          color: #47617f;
          font-size: 12px;
          font-weight: 800;
        }

        .aq-ticket-list {
          padding: 10px;
          max-height: 420px;
          overflow-y: auto;
        }

        .aq-ticket {
          width: 100%;
          display: block;
          text-align: left;
          border: 1px solid transparent;
          border-radius: 12px;
          background: #f8fafd;
          padding: 13px;
          margin-bottom: 8px;
          cursor: pointer;
          transition: .2s ease;
          color: inherit;
        }

        .aq-ticket:last-child {
          margin-bottom: 0;
        }

        .aq-ticket:hover {
          border-color: #c9def6;
          background: #f1f7ff;
          transform: translateY(-1px);
        }

        .aq-ticket.selected {
          border-color: #79ade9;
          background: #edf5ff;
          box-shadow: inset 3px 0 #397fca;
        }

        .aq-ticket-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 8px;
        }

        .aq-ticket-subject {
          color: #243d5e;
          font-size: 13px;
          font-weight: 750;
          overflow-wrap: anywhere;
        }

        .aq-status {
          white-space: nowrap;
          padding: 4px 7px;
          border-radius: 7px;
          font-size: 10px;
          font-weight: 750;
          background: #eef2f7;
          color: #64748b;
        }

        .status-open {
          background: #fff4df;
          color: #a56b12;
        }

        .status-in_progress {
          background: #e8f2ff;
          color: #2868b4;
        }

        .status-resolved {
          background: #e8f8ef;
          color: #23834c;
        }

        .status-closed {
          background: #f0f1f4;
          color: #6c7480;
        }

        .aq-ticket-owner {
          display: block;
          color: #8291a6;
          font-size: 10px;
          margin-top: 8px;
          overflow-wrap: anywhere;
        }

        .aq-ticket-bottom {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          margin-top: 11px;
          color: #8997aa;
          font-size: 10px;
        }

        .aq-ticket-bottom span:first-child {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .aq-empty-small {
          padding: 34px 12px;
          text-align: center;
          color: #9aa8ba;
          font-size: 12px;
        }

        .aq-empty-small svg {
          margin-bottom: 8px;
        }

        .aq-empty-small p {
          margin: 0;
        }

        .aq-conversation {
          margin-top: 20px;
          border: 1px solid #e3ebf5;
          border-radius: 17px;
          background: #fff;
          overflow: hidden;
          box-shadow: 0 5px 20px rgba(28, 62, 105, .045);
        }

        .aq-conversation-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          padding: 17px 19px;
          border-bottom: 1px solid #edf1f7;
        }

        .aq-conversation-header h3 {
          margin: 0;
          color: #1b3455;
          font-size: 15px;
          font-weight: 800;
          overflow-wrap: anywhere;
        }

        .aq-conversation-header p {
          margin: 5px 0 0;
          color: #8997aa;
          font-size: 11px;
        }

        .aq-status-select {
          border: 1px solid #dce6f2;
          border-radius: 9px;
          padding: 9px 11px;
          color: #315171;
          background: #f8fbff;
          font-size: 12px;
          outline: none;
        }

        .aq-status-select:disabled {
          opacity: .6;
        }

        .aq-messages {
          display: flex;
          flex-direction: column;
          gap: 13px;
          padding: 18px;
          max-height: 470px;
          overflow-y: auto;
          background: #f8fafd;
        }

        .aq-message {
          max-width: 82%;
          padding: 12px 14px;
          border: 1px solid #e4ebf4;
          border-radius: 13px;
          background: #fff;
          align-self: flex-start;
          overflow-wrap: anywhere;
        }

        .aq-message.admin {
          align-self: flex-end;
          border-color: #cfe2fa;
          background: #edf5ff;
        }

        .aq-message-label {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 7px;
          color: #66809e;
          font-size: 10px;
          font-weight: 800;
        }

        .aq-message p {
          margin: 0;
          color: #344b67;
          font-size: 13px;
          line-height: 1.6;
          white-space: pre-wrap;
        }

        .aq-attachments {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }

        .aq-attachment {
          display: block;
          width: 115px;
          height: 90px;
          overflow: hidden;
          border-radius: 9px;
          border: 1px solid #dce6f1;
          background: #f0f4f8;
        }

        .aq-attachment img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .aq-attachment-missing {
          width: 115px;
          min-height: 65px;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px;
          border-radius: 9px;
          background: #eef3f8;
          color: #71839a;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .aq-message-time {
          display: block;
          margin-top: 8px;
          text-align: right;
          color: #98a5b5;
          font-size: 9px;
        }

        .aq-reply {
          padding: 16px 18px;
          border-top: 1px solid #edf1f7;
        }

        .aq-reply textarea {
          width: 100%;
          min-height: 85px;
          resize: vertical;
          box-sizing: border-box;
          border: 1px solid #dce6f2;
          border-radius: 11px;
          padding: 12px;
          outline: none;
          color: #29415e;
          font: inherit;
          font-size: 13px;
        }

        .aq-reply textarea:focus {
          border-color: #78aee9;
          box-shadow: 0 0 0 3px rgba(75, 139, 210, .1);
        }

        .aq-reply-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-top: 12px;
        }

        .aq-attach-button {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 9px 12px;
          border: 1px solid #dce6f2;
          border-radius: 9px;
          background: #fff;
          color: #4d6887;
          font-size: 12px;
          cursor: pointer;
        }

        .aq-send-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 10px 17px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(135deg, #347fce, #2863ad);
          color: #fff;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
          transition: .2s ease;
        }

        .aq-send-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 15px rgba(42, 105, 180, .2);
        }

        .aq-send-button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .aq-photo-preview {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 11px;
        }

        .aq-photo-chip {
          display: flex;
          align-items: center;
          gap: 7px;
          max-width: 220px;
          padding: 6px 8px;
          border-radius: 8px;
          background: #edf4fc;
          color: #526b89;
          font-size: 10px;
        }

        .aq-photo-chip span {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .aq-photo-chip button {
          display: grid;
          place-items: center;
          border: 0;
          background: transparent;
          color: #71839a;
          cursor: pointer;
        }

        .aq-alert {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 11px 13px;
          margin-bottom: 14px;
          border-radius: 10px;
          font-size: 12px;
        }

        .aq-alert.error {
          color: #b33d49;
          background: #fff0f1;
          border: 1px solid #f5d4d7;
        }

        .aq-alert.success {
          color: #237d50;
          background: #eaf8f0;
          border: 1px solid #ccebd9;
        }

        .aq-loading,
        .aq-no-selection {
          padding: 45px 15px;
          text-align: center;
          color: #8293a9;
          background: #fff;
          border: 1px solid #e5edf6;
          border-radius: 15px;
          margin-top: 18px;
          font-size: 13px;
        }

        .aq-loading svg {
          margin-bottom: 9px;
        }

        @media (max-width: 900px) {
          .aq-columns {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .aq-header h2 {
            font-size: 21px;
          }

          .aq-search {
            min-width: 0;
            flex: 1;
          }

          .aq-message {
            max-width: 94%;
          }

          .aq-conversation-header {
            align-items: flex-start;
          }
        }
      `}</style>

      <div className="aq-header">
        <div>
          <h2>Support Queries</h2>
          <p>Manage customer and worker support conversations.</p>
        </div>

        <div className="aq-header-actions">
          <label className="aq-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search queries..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          <button
            type="button"
            className="aq-refresh"
            onClick={loadTickets}
            title="Refresh queries"
            disabled={loading}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>

      {error && (
        <div className="aq-alert error">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {notice && (
        <div className="aq-alert success">
          <CheckCircle2 size={16} />
          {notice}
        </div>
      )}

      {loading ? (
        <div className="aq-loading">
          <LoaderCircle size={25} />
          <p>Loading support queries...</p>
        </div>
      ) : (
        <>
          <div className="aq-columns">
            {renderTicketList(userTickets, "user")}
            {renderTicketList(workerTickets, "worker")}
          </div>

          {selectedTicket ? (
            <section className="aq-conversation">
              <div className="aq-conversation-header">
                <div>
                  <h3>{selectedTicket.subject || "Support conversation"}</h3>
                  <p>
                    {selectedTicket.owner_role === "worker" ? "Worker" : "User"}
                    {" · "}Owner ID: {selectedTicket.owner_id}
                    {" · "}Created: {formatDate(selectedTicket.created_at)}
                  </p>
                </div>

                <select
                  className="aq-status-select"
                  value={selectedTicket.status}
                  onChange={(event) => updateStatus(event.target.value)}
                  disabled={statusSaving}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="aq-messages">
                {messages.length === 0 ? (
                  <div className="aq-no-selection">
                    No messages found in this conversation.
                  </div>
                ) : (
                  messages.map((message) => {
                    const isAdmin = message.sender_role === "admin";

                    return (
                      <div
                        key={message.id}
                        className={`aq-message ${isAdmin ? "admin" : ""}`}
                      >
                        <div className="aq-message-label">
                          <span>
                            {isAdmin
                              ? "HOMEGENIX SUPPORT"
                              : message.sender_role === "worker"
                                ? "WORKER"
                                : "CUSTOMER"}
                          </span>

                          <span>{isAdmin ? "Admin reply" : "Query"}</span>
                        </div>

                        <p>{message.message}</p>

                        {message.attachments?.length > 0 && (
                          <div className="aq-attachments">
                            {message.attachments.map((attachment, index) =>
                              attachment.url ? (
                                <a
                                  className="aq-attachment"
                                  href={attachment.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  key={`${message.id}-${index}`}
                                  title={attachment.name}
                                >
                                  <img
                                    src={attachment.url}
                                    alt={
                                      attachment.name || "Support attachment"
                                    }
                                  />
                                </a>
                              ) : (
                                <div
                                  className="aq-attachment-missing"
                                  key={`${message.id}-${index}`}
                                >
                                  <ImageIcon size={15} />
                                  {attachment.name || "Photo unavailable"}
                                </div>
                              )
                            )}
                          </div>
                        )}

                        <span className="aq-message-time">
                          <Clock
                            size={10}
                            style={{
                              display: "inline",
                              verticalAlign: "middle",
                              marginRight: 4,
                            }}
                          />
                          {formatDate(message.created_at)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {selectedTicket.status === "closed" ||
              selectedTicket.status === "resolved" ? (
                <div className="aq-no-selection">
                  This query is {selectedTicket.status}. Change its status to
                  Open or In Progress if you need to reply.
                </div>
              ) : (
                <div className="aq-reply">
                  <textarea
                    placeholder="Write your reply to the customer or worker..."
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    disabled={sending}
                  />

                  {photos.length > 0 && (
                    <div className="aq-photo-preview">
                      {photos.map((photo, index) => (
                        <div
                          className="aq-photo-chip"
                          key={`${photo.name}-${index}`}
                        >
                          <ImageIcon size={13} />
                          <span>{photo.name}</span>

                          <button
                            type="button"
                            onClick={() => removePhoto(index)}
                            aria-label={`Remove ${photo.name}`}
                            disabled={sending}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="aq-reply-bottom">
                    <label className="aq-attach-button">
                      <Paperclip size={15} />
                      Attach photos ({photos.length}/{MAX_PHOTOS})

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        hidden
                        onChange={handlePhotoChange}
                        disabled={sending || photos.length >= MAX_PHOTOS}
                      />
                    </label>

                    <button
                      type="button"
                      className="aq-send-button"
                      onClick={sendReply}
                      disabled={
                        sending || (!reply.trim() && photos.length === 0)
                      }
                    >
                      {sending ? (
                        <LoaderCircle size={15} />
                      ) : (
                        <Send size={15} />
                      )}

                      {sending ? "Sending..." : "Send Reply"}
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <div className="aq-no-selection">
              <MessageSquare size={27} />
              <p>
                Select a query from either section to view its conversation.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}