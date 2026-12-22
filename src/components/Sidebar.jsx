
import {
  LayoutDashboard,
  UserRound,
  History,
  Search,
  BriefcaseBusiness,
  Wallet,
  HelpCircle,
  X,
  ArrowUpRight,
  Sparkles,
  LogOut,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";

const userLinks = [
  {
    label: "Overview",
    icon: LayoutDashboard,
    page: "dashboard",
    description: "Your home dashboard",
  },
  {
    label: "Explore Workers",
    icon: Search,
    page: "workers",
    description: "Find service professionals",
  },
  {
    label: "Booking History",
    icon: History,
    page: "history",
    description: "Track your bookings",
  },
  {
    label: "My Profile",
    icon: UserRound,
    page: "profile",
    description: "Manage your account",
  },
  {
    label: "Help & Support",
    icon: HelpCircle,
    page: "support",
    description: "We're here to help",
  },
];

const workerLinks = [
  {
    label: "Overview",
    icon: LayoutDashboard,
    page: "dashboard",
    description: "Your work dashboard",
  },
  {
    label: "My Jobs",
    icon: BriefcaseBusiness,
    page: "jobs",
    description: "Manage service requests",
  },
  {
    label: "My Earnings",
    icon: Wallet,
    page: "earnings",
    description: "View your income",
  },
  {
    label: "My Profile",
    icon: UserRound,
    page: "profile",
    description: "Manage your details",
  },
];

export default function Sidebar({
  mode,
  activePage = "dashboard",
  onNavigate,
  open = false,
  onClose,
}) {
  const links = mode === "worker" ? workerLinks : userLinks;

  const navigate = useNavigate();
  const { logout } = useApp();

  const handleLogout = async () => {
    try {
      await logout();
      onClose?.();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Unable to logout. Please try again.");
    }
  };

  return (
    <>
      <style>{`
        .home-sidebar {
          position: fixed !important;
          top: 102px !important;
          left: 0 !important;
          bottom: 0 !important;
          width: 260px !important;
          height: calc(100dvh - 102px) !important;
          z-index: 950 !important;
          display: flex !important;
          flex-direction: column !important;
          justify-content: space-between !important;
          padding: 23px 15px 16px !important;
          box-sizing: border-box !important;
          overflow-x: hidden !important;
          overflow-y: auto !important;

          background:
            radial-gradient(
              circle at 0% 0%,
              rgba(58, 139, 232, 0.15),
              transparent 38%
            ),
            linear-gradient(
              180deg,
              #101d33 0%,
              #0b1528 55%,
              #091222 100%
            ) !important;

          border-right: 1px solid rgba(135, 179, 231, 0.15) !important;

          transform: translateX(-105%) !important;
          visibility: hidden !important;
          pointer-events: none !important;

          transition:
            transform 0.32s cubic-bezier(.22,.8,.25,1),
            visibility 0.32s ease !important;

          scrollbar-width: thin;
          scrollbar-color: rgba(111, 161, 220, 0.25) transparent;
        }

        .home-sidebar.sidebar-open {
          transform: translateX(0) !important;
          visibility: visible !important;
          pointer-events: auto !important;
        }

        .home-sidebar .sidebar-top {
          width: 100%;
          flex-shrink: 0;
        }

        .home-sidebar .sidebar-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 0 5px 20px;
          border-bottom: 1px solid rgba(144, 179, 222, 0.11);
          margin-bottom: 20px;
        }

        .home-sidebar .sidebar-section-label {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #7794b9;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .home-sidebar .sidebar-label-line {
          display: inline-block;
          width: 18px;
          height: 2px;
          border-radius: 5px;
          background: #65b5ff;
          box-shadow: 0 0 10px rgba(101, 181, 255, 0.55);
        }

        .home-sidebar .sidebar-close {
          width: 35px;
          height: 35px;
          flex-shrink: 0;
          display: flex !important;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(145, 180, 225, 0.17);
          border-radius: 10px;
          background: rgba(42, 65, 96, 0.55);
          color: #c8ddf5;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .home-sidebar .sidebar-close:hover {
          background: rgba(65, 133, 208, 0.28);
          color: white;
          border-color: rgba(113, 183, 255, 0.5);
          transform: rotate(90deg);
        }

        .home-sidebar .sidebar-links {
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 100%;
        }

        .home-sidebar .sidebar-link {
          position: relative;
          width: 100%;
          min-height: 66px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 11px;
          border: 1px solid transparent;
          border-radius: 13px;
          background: transparent;
          color: #a6b8d0;
          text-align: left;
          cursor: pointer;
          transition:
            background 0.2s ease,
            border-color 0.2s ease,
            transform 0.2s ease,
            color 0.2s ease;
        }

        .home-sidebar .sidebar-link:hover {
          background: rgba(65, 113, 170, 0.13);
          border-color: rgba(117, 165, 222, 0.13);
          color: #eef6ff;
          transform: translateX(3px);
        }

        .home-sidebar .sidebar-link.active {
          background:
            linear-gradient(
              110deg,
              rgba(53, 133, 219, 0.25),
              rgba(47, 91, 157, 0.12)
            );
          border-color: rgba(103, 174, 255, 0.25);
          color: #eaf5ff;
          box-shadow:
            inset 3px 0 0 #65b5ff,
            0 7px 20px rgba(0, 0, 0, 0.1);
        }

        .home-sidebar .sidebar-link-icon {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 11px;
          background: rgba(105, 146, 197, 0.1);
          color: #8daed3;
          transition: 0.2s ease;
        }

        .home-sidebar .sidebar-link.active .sidebar-link-icon {
          background: rgba(77, 158, 255, 0.2);
          color: #91ccff;
          box-shadow: 0 0 16px rgba(74, 155, 255, 0.1);
        }

        .home-sidebar .sidebar-link:hover .sidebar-link-icon {
          color: #a9d7ff;
          background: rgba(80, 148, 220, 0.17);
        }

        .home-sidebar .sidebar-link-content {
          display: flex;
          flex: 1;
          min-width: 0;
          flex-direction: column;
          gap: 4px;
        }

        .home-sidebar .sidebar-link-title {
          color: inherit;
          font-size: 12px;
          font-weight: 750;
          line-height: 1.3;
        }

        .home-sidebar .sidebar-link-description {
          color: #758ba9;
          font-size: 10px;
          line-height: 1.35;
        }

        .home-sidebar .sidebar-active-indicator {
          width: 22px;
          height: 22px;
          display: grid;
          place-items: center;
          color: #80c4ff;
        }

        /* LOGOUT BUTTON */
        .home-sidebar .sidebar-logout {
          width: 100%;
          min-height: 55px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 9px 11px;
          margin-top: 8px;
          margin-bottom: 0;
          border: 1px solid rgba(255, 115, 130, 0.22);
          border-radius: 12px;
          background: rgba(180, 55, 75, 0.09);
          color: #ff9ca8;
          cursor: pointer;
          text-align: left;
          transition: all 0.22s ease;
        }

        .home-sidebar .sidebar-logout:hover {
          background: rgba(210, 65, 85, 0.19);
          border-color: rgba(255, 115, 130, 0.48);
          color: #ffd0d5;
          transform: translateX(3px);
          box-shadow: 0 5px 18px rgba(190, 50, 70, 0.1);
        }

        .home-sidebar .sidebar-logout-icon {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 11px;
          background: rgba(230, 75, 95, 0.13);
        }

        .home-sidebar .sidebar-logout-text {
          font-size: 12px;
          font-weight: 750;
        }

        .home-sidebar .sidebar-bottom {
          width: 100%;
          flex-shrink: 0;
          margin-top: 25px;
        }

        .home-sidebar .sidebar-promo {
          position: relative;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 14px 12px;
          border: 1px solid rgba(105, 169, 235, 0.17);
          border-radius: 14px;
          background:
            linear-gradient(
              130deg,
              rgba(41, 87, 137, 0.24),
              rgba(22, 39, 64, 0.65)
            );
        }

        .home-sidebar .sidebar-promo-icon {
          width: 35px;
          height: 35px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 10px;
          color: #8dcaff;
          background: rgba(74, 150, 229, 0.16);
        }

        .home-sidebar .sidebar-promo-content {
          display: flex;
          flex: 1;
          min-width: 0;
          flex-direction: column;
          gap: 4px;
        }

        .home-sidebar .sidebar-promo-content strong {
          color: #e6f2ff;
          font-size: 11px;
          letter-spacing: 1px;
        }

        .home-sidebar .sidebar-promo-content span {
          color: #829ab8;
          font-size: 9px;
        }

        .home-sidebar .sidebar-promo-status {
          width: 7px;
          height: 7px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #42dfb0;
          box-shadow: 0 0 10px rgba(66, 223, 176, 0.6);
        }

        .home-sidebar .sidebar-footer {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 15px 4px 2px;
          color: #7087a5;
          font-size: 10px;
        }

        .home-sidebar .sidebar-footer-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #65b5ff;
        }

        .sidebar-mobile-backdrop {
          display: none;
          position: fixed;
          inset: 102px 0 0 0;
          z-index: 940;
          width: 100%;
          height: calc(100dvh - 102px);
          padding: 0;
          border: 0;
          background: rgba(2, 8, 19, 0.65);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
        }

        @media (max-width: 900px) {
          .home-sidebar {
            width: min(290px, 85vw) !important;
            z-index: 960 !important;
            box-shadow: 18px 0 55px rgba(0, 0, 0, 0.35);
          }

          .sidebar-mobile-backdrop {
            display: block;
          }
        }

        @media (max-width: 600px) {
          .home-sidebar {
            top: 80px !important;
            height: calc(100dvh - 80px) !important;
            padding: 19px 13px 14px !important;
          }

          .sidebar-mobile-backdrop {
            inset: 80px 0 0 0;
            height: calc(100dvh - 80px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .home-sidebar,
          .home-sidebar * {
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {open && (
        <button
          type="button"
          className="sidebar-mobile-backdrop"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}

      <aside
        className={`home-sidebar ${open ? "sidebar-open" : ""}`}
        aria-label="Main navigation"
        aria-hidden={!open}
      >
        <div className="sidebar-top">
          <div className="sidebar-heading">
            <div className="sidebar-section-label">
              <span className="sidebar-label-line" />
              <span>MAIN MENU</span>
            </div>

            <button
              type="button"
              className="sidebar-close"
              onClick={onClose}
              aria-label="Close sidebar"
              tabIndex={open ? 0 : -1}
            >
              <X size={19} />
            </button>
          </div>

          <nav className="sidebar-links">
            {links.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.page;

              return (
                <button
                  type="button"
                  key={item.page}
                  className={`sidebar-link ${isActive ? "active" : ""}`}
                  onClick={() => {
                    onNavigate?.(item.page);
                    onClose?.();
                  }}
                  aria-current={isActive ? "page" : undefined}
                  tabIndex={open ? 0 : -1}
                >
                  <span className="sidebar-link-icon">
                    <Icon size={19} strokeWidth={2} />
                  </span>

                  <span className="sidebar-link-content">
                    <span className="sidebar-link-title">
                      {item.label}
                    </span>

                    <span className="sidebar-link-description">
                      {item.description}
                    </span>
                  </span>

                  {isActive && (
                    <span className="sidebar-active-indicator">
                      <ArrowUpRight size={15} />
                    </span>
                  )}
                </button>
              );
            })}

            {/* LOGOUT - AFTER THE LAST MENU ITEM */}
            <button
              type="button"
              className="sidebar-logout"
              onClick={handleLogout}
              aria-label="Logout from HOMEGENIX"
              tabIndex={open ? 0 : -1}
            >
              <span className="sidebar-logout-icon">
                <LogOut size={18} />
              </span>

              <span className="sidebar-logout-text">
                Logout
              </span>
            </button>
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-promo">
            <div className="sidebar-promo-icon">
              <Sparkles size={18} />
            </div>

            <div className="sidebar-promo-content">
              <strong>HOMEGENIX</strong>
              <span>Your home, our priority.</span>
            </div>

            <span className="sidebar-promo-status" />
          </div>

          <div className="sidebar-footer">
            <span className="sidebar-footer-dot" />
            <span>Premium home services</span>
          </div>
        </div>
      </aside>
    </>
  );
}
