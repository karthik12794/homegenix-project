
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

import {
  Bell,
  CheckCheck,
  X,
  Clock,
  Check,
  Sparkles,
} from "lucide-react";

import { useApp } from "../context/AppContext";

export default function NotificationPanel({
  onClose,
  mode = "user",
}) {
  const {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();

  // Keep customer and worker notifications separate.
  const notificationRole =
    mode === "worker" ? "worker" : "user";

  const notifications = getNotifications(notificationRole);

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  // CLOSE WITH ESCAPE AND LOCK BACKGROUND SCROLL
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const notificationContent = (
    <>
      <style>{`
        .hg-notification-overlay {
          position: fixed;
          inset: 0;
          z-index: 99999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          box-sizing: border-box;
          background: rgba(3, 10, 24, 0.78);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }

        .hg-notification-panel {
          position: relative;
          width: min(560px, 100%);
          max-height: min(720px, 88vh);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid rgba(95, 174, 255, 0.42);
          border-radius: 24px;
          color: #edf6ff;
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(49, 133, 255, 0.16),
              transparent 38%
            ),
            linear-gradient(145deg, #142a49, #0c1b32 75%);
          box-shadow:
            0 0 0 1px rgba(255,255,255,0.04),
            0 25px 90px rgba(0,0,0,0.65),
            0 0 35px rgba(45, 139, 255, 0.18);
        }

        .hg-notification-header {
          position: relative;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 25px 26px 21px;
          padding-right: 76px;
          border-bottom: 1px solid rgba(255,255,255,0.09);
        }

        .hg-notification-heading {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
        }

        .hg-notification-icon {
          width: 46px;
          height: 46px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #8bd8ff;
          border: 1px solid rgba(102,190,255,0.25);
          border-radius: 14px;
          background: rgba(53,145,255,0.15);
          box-shadow: 0 0 20px rgba(53,145,255,0.14);
        }

        .hg-notification-heading h3 {
          margin: 0;
          color: #f5f9ff;
          font-size: 21px;
          font-weight: 800;
        }

        .hg-notification-heading p {
          margin: 5px 0 0;
          color: #9eb4d0;
          font-size: 12px;
        }

        .hg-notification-close {
          position: absolute;
          top: 18px;
          right: 18px;
          z-index: 20;
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(255,255,255,0.18);
          border-radius: 13px;
          color: #ffffff;
          background: rgba(255,255,255,0.10);
          cursor: pointer;
          transition: 0.25s ease;
        }

        .hg-notification-close:hover {
          color: #ffffff;
          border-color: rgba(255,110,110,0.65);
          background: rgba(220,65,80,0.25);
          box-shadow: 0 0 18px rgba(255,80,95,0.2);
          transform: rotate(90deg);
        }

        .hg-notification-toolbar {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 15px 25px;
          border-bottom: 1px solid rgba(255,255,255,0.07);
        }

        .hg-notification-toolbar > span {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #80caff;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.2px;
        }

        .hg-notification-toolbar button {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 11px;
          border: 1px solid rgba(93,168,255,0.22);
          border-radius: 9px;
          color: #a9d7ff;
          background: rgba(51,130,225,0.10);
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .hg-notification-toolbar button:hover:not(:disabled) {
          color: #ffffff;
          background: rgba(51,130,225,0.25);
          box-shadow: 0 0 14px rgba(51,130,225,0.18);
        }

        .hg-notification-toolbar button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .hg-notification-list {
          flex: 1;
          min-height: 100px;
          overflow-y: auto;
          overscroll-behavior: contain;
          padding: 14px 20px;
          scrollbar-width: thin;
          scrollbar-color: #3679bd transparent;
        }

        .hg-notification-list::-webkit-scrollbar {
          width: 6px;
        }

        .hg-notification-list::-webkit-scrollbar-thumb {
          border-radius: 20px;
          background: #3679bd;
        }

        .hg-notification-item {
          position: relative;
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 17px 14px;
          margin-bottom: 10px;
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 15px;
          background: rgba(255,255,255,0.035);
          transition: 0.22s ease;
        }

        .hg-notification-item:hover {
          border-color: rgba(90,170,255,0.28);
          background: rgba(60,130,220,0.10);
          transform: translateY(-2px);
        }

        .hg-notification-item.unread {
          border-color: rgba(68,155,255,0.24);
          background: rgba(48,126,220,0.10);
        }

        .hg-notification-status {
          width: 9px;
          flex-shrink: 0;
          padding-top: 6px;
        }

        .hg-notification-status span {
          display: block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #55c9ff;
          box-shadow: 0 0 12px rgba(85,201,255,0.8);
        }

        .hg-notification-content {
          flex: 1;
          min-width: 0;
        }

        .hg-notification-content h4 {
          margin: 0 0 6px;
          color: #f1f7ff;
          font-size: 14px;
          font-weight: 750;
        }

        .hg-notification-content p {
          margin: 0;
          color: #a9bdd6;
          font-size: 12px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .hg-notification-content small {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 10px;
          color: #7794b5;
          font-size: 10px;
        }

        .hg-notification-mark {
          width: 31px;
          height: 31px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(83,205,155,0.25);
          border-radius: 9px;
          color: #68e0b1;
          background: rgba(55,190,140,0.10);
          cursor: pointer;
          transition: 0.2s ease;
        }

        .hg-notification-mark:hover {
          color: #ffffff;
          background: rgba(55,190,140,0.30);
          box-shadow: 0 0 13px rgba(55,190,140,0.2);
        }

        .hg-notification-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          min-height: 230px;
          padding: 25px;
        }

        .hg-notification-empty > div {
          width: 65px;
          height: 65px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 15px;
          border: 1px solid rgba(91,174,255,0.25);
          border-radius: 20px;
          color: #82ceff;
          background: rgba(55,140,240,0.12);
          box-shadow: 0 0 25px rgba(55,140,240,0.12);
        }

        .hg-notification-empty h4 {
          margin: 0 0 8px;
          color: #f2f7ff;
          font-size: 17px;
        }

        .hg-notification-empty p {
          margin: 0;
          color: #91a9c5;
          font-size: 12px;
        }

        .hg-notification-footer {
          flex-shrink: 0;
          padding: 15px;
          border-top: 1px solid rgba(255,255,255,0.08);
          color: #718eaf;
          text-align: center;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        @media (max-width: 600px) {
          .hg-notification-overlay {
            padding: 12px;
          }

          .hg-notification-panel {
            max-height: 88vh;
            border-radius: 19px;
          }

          .hg-notification-header {
            padding: 20px 65px 17px 17px;
          }

          .hg-notification-heading h3 {
            font-size: 18px;
          }

          .hg-notification-toolbar {
            padding: 13px 15px;
          }

          .hg-notification-list {
            padding: 12px;
          }

          .hg-notification-item {
            padding: 14px 10px;
          }

          .hg-notification-close {
            top: 14px;
            right: 13px;
            width: 38px;
            height: 38px;
          }
        }
      `}</style>

      <motion.div
        className="hg-notification-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            onClose?.();
          }
        }}
      >
        <motion.div
          className="hg-notification-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hg-notification-title"
          initial={{ opacity: 0, y: 35, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 25, scale: 0.94 }}
          transition={{
            type: "spring",
            stiffness: 260,
            damping: 25,
          }}
          onMouseDown={(event) => event.stopPropagation()}
        >
          {/* HEADER */}
          <div className="hg-notification-header">
            <div className="hg-notification-heading">
              <div className="hg-notification-icon">
                <Bell size={20} />
              </div>

              <div>
                <h3 id="hg-notification-title">
                  Notifications
                </h3>

                <p>
                  {unreadCount > 0
                    ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
                    : "You're all caught up"}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="hg-notification-close"
              onClick={onClose}
              aria-label="Close notifications"
              title="Close notifications"
            >
              <X size={21} />
            </button>
          </div>

          {/* TOOLBAR */}
          <div className="hg-notification-toolbar">
            <span>
              <Sparkles size={14} />
              RECENT ACTIVITY
            </span>

            <button
              type="button"
              onClick={() =>
                markAllNotificationsRead(notificationRole)
              }
              disabled={unreadCount === 0}
            >
              <CheckCheck size={15} />
              Mark all read
            </button>
          </div>

          {/* NOTIFICATION LIST */}
          <div className="hg-notification-list">
            {notifications.length === 0 ? (
              <div className="hg-notification-empty">
                <div>
                  <Bell size={30} />
                </div>

                <h4>No notifications yet</h4>

                <p>
                  Updates about your activities will appear here.
                </p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {notifications.map((item, index) => (
                  <motion.div
                    key={item.id}
                    className={`hg-notification-item ${
                      item.read ? "read" : "unread"
                    }`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 25 }}
                    transition={{ delay: index * 0.035 }}
                    layout
                  >
                    <div className="hg-notification-status">
                      {!item.read && <span />}
                    </div>

                    <div className="hg-notification-content">
                      <h4>{item.title}</h4>
                      <p>{item.message}</p>

                      <small>
                        <Clock size={12} />
                        {item.time || "Recently"}
                      </small>
                    </div>

                    {!item.read && (
                      <button
                        type="button"
                        className="hg-notification-mark"
                        onClick={() =>
                          markNotificationRead(
                            item.id,
                            notificationRole
                          )
                        }
                        aria-label="Mark notification as read"
                        title="Mark as read"
                      >
                        <Check size={16} />
                      </button>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>

          {/* FOOTER */}
          <div className="hg-notification-footer">
            HOMEGENIX · KEEPING YOU UPDATED
          </div>
        </motion.div>
      </motion.div>
    </>
  );

  return createPortal(notificationContent, document.body);
}
