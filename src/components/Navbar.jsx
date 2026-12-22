
import {
  Bell,
  UserRound,
  Menu,
  X,
  ArrowLeftRight,
  ChevronDown,
  LogOut,
} from "lucide-react";

export default function Navbar({
  user,
  mode,
  onProfileClick,
  onNotificationClick,
  onMenuClick,
  onSwitchMode,
  onLogout,
  sidebarOpen = false,
}) {
  const displayName =
    user?.name || user?.username || "My Account";

  const handleLogout = async () => {
    if (typeof onLogout === "function") {
      await onLogout();
    }
  };

  return (
    <>
      <style>{`
        .home-navbar {
          position: sticky !important;
          top: 0 !important;
          left: 0 !important;
          z-index: 1000 !important;
          width: 100% !important;
          height: 102px !important;
          min-height: 102px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          gap: 20px !important;
          padding: 0 30px !important;
          box-sizing: border-box !important;
          background: rgba(8, 17, 33, 0.96) !important;
          border-bottom: 1px solid rgba(135, 179, 231, 0.13) !important;
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
        }

        .home-navbar *,
        .home-navbar *::before,
        .home-navbar *::after {
          box-sizing: border-box;
        }

        .home-navbar .navbar-brand {
          display: flex;
          align-items: center;
          gap: 15px;
          min-width: 0;
          flex-shrink: 0;
        }

        .home-navbar .navbar-menu {
          width: 49px;
          height: 49px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(139, 180, 228, 0.17);
          border-radius: 15px;
          background: linear-gradient(
            145deg,
            rgba(33, 57, 88, 0.9),
            rgba(17, 32, 54, 0.9)
          );
          color: #b8d7f8;
          cursor: pointer;
          transition: 0.25s ease;
        }

        .home-navbar .navbar-menu:hover,
        .home-navbar .navbar-menu.active {
          color: #ffffff;
          border-color: rgba(101, 181, 255, 0.5);
          background: rgba(46, 111, 184, 0.3);
          box-shadow: 0 0 20px rgba(64, 147, 231, 0.13);
        }

        .home-navbar .navbar-menu.active {
          transform: rotate(90deg);
        }

        .home-navbar .navbar-brand-mark {
          position: relative;
          width: 50px;
          height: 50px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 16px;
          background: linear-gradient(140deg, #42c4f4, #3979ed);
          box-shadow: 0 7px 22px rgba(51, 143, 243, 0.3);
        }

        .home-navbar .navbar-brand-mark span {
          color: #ffffff;
          font-size: 31px;
          line-height: 1;
          font-weight: 900;
        }

        .home-navbar .navbar-brand-mark i {
          position: absolute;
          right: 5px;
          bottom: 5px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #ffffff;
          box-shadow: 0 0 9px rgba(255, 255, 255, 0.8);
        }

        .home-navbar .navbar-brand-text {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
        }

        .home-navbar .navbar-name {
          color: #f1f6ff;
          font-size: 20px;
          font-weight: 900;
          letter-spacing: 2px;
          white-space: nowrap;
        }

        .home-navbar .navbar-tagline {
          color: #8299b8;
          font-size: 9px;
          font-weight: 750;
          letter-spacing: 1.6px;
          white-space: nowrap;
        }

        .home-navbar .navbar-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 12px;
          min-width: 0;
          flex: 1;
          flex-shrink: 0;
        }

        .home-navbar .navbar-mode {
          display: flex;
          align-items: center;
          gap: 10px;
          min-height: 43px;
          padding: 0 16px;
          border: 1px solid rgba(122, 170, 222, 0.16);
          border-radius: 30px;
          background: rgba(26, 47, 74, 0.6);
          color: #b8cce4;
          font-size: 12px;
          font-weight: 750;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .home-navbar .navbar-mode-indicator {
          width: 8px;
          height: 8px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #43ddb0;
          box-shadow: 0 0 11px rgba(67, 221, 176, 0.65);
        }

        .home-navbar .navbar-action-divider {
          width: 1px;
          height: 33px;
          background: rgba(140, 176, 219, 0.15);
          flex-shrink: 0;
        }

        .home-navbar .navbar-icon-button {
          position: relative;
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(139, 180, 228, 0.16);
          border-radius: 14px;
          background: rgba(24, 43, 68, 0.8);
          color: #b8d8f7;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .home-navbar .navbar-icon-button:hover {
          color: #ffffff;
          border-color: rgba(105, 181, 255, 0.45);
          background: rgba(44, 99, 158, 0.3);
        }

        .home-navbar .navbar-notification-dot {
          position: absolute;
          top: 10px;
          right: 10px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #60c5ff;
          box-shadow: 0 0 8px rgba(96, 197, 255, 0.7);
        }

        .home-navbar .navbar-switch {
          min-height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 0 17px;
          border: 1px solid rgba(125, 164, 214, 0.19);
          border-radius: 13px;
          background: rgba(27, 44, 72, 0.85);
          color: #d2e3f8;
          font-size: 12px;
          font-weight: 750;
          white-space: nowrap;
          cursor: pointer;
          transition: 0.2s ease;
          flex-shrink: 0;
        }

        .home-navbar .navbar-switch:hover {
          border-color: rgba(105, 181, 255, 0.45);
          background: rgba(47, 91, 146, 0.42);
          color: white;
          transform: translateY(-1px);
        }

        .home-navbar .navbar-profile {
          min-height: 56px;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 5px 12px 5px 7px;
          border: 1px solid rgba(132, 172, 223, 0.17);
          border-radius: 16px;
          background: rgba(23, 40, 64, 0.8);
          color: #dceaff;
          cursor: pointer;
          transition: 0.2s ease;
          flex-shrink: 0;
        }

        .home-navbar .navbar-profile:hover {
          border-color: rgba(105, 181, 255, 0.42);
          background: rgba(40, 71, 111, 0.75);
        }

        .home-navbar .navbar-profile-avatar {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          overflow: hidden;
          border-radius: 12px;
          background: linear-gradient(145deg, #3d9ce9, #6656bc);
          color: #ffffff;
        }

        .home-navbar .navbar-profile-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .home-navbar .navbar-profile-details {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 4px;
          max-width: 110px;
        }

        .home-navbar .navbar-profile-details strong {
          max-width: 110px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          color: #f0f6ff;
          font-size: 12px;
          font-weight: 800;
        }

        .home-navbar .navbar-profile-details small {
          color: #8da3c0;
          font-size: 10px;
          white-space: nowrap;
        }

        .home-navbar .navbar-profile-chevron {
          color: #91a9c8;
          flex-shrink: 0;
        }

        /* LOGOUT BUTTON */
        .home-navbar .navbar-logout {
          min-height: 48px;
          min-width: 105px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 0 17px;
          border: 1px solid rgba(255, 112, 125, 0.4);
          border-radius: 13px;
          background: rgba(112, 37, 53, 0.3);
          color: #ffabb5;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
          cursor: pointer;
          transition: 0.25s ease;
        }

        .home-navbar .navbar-logout:hover {
          color: #ffffff;
          border-color: rgba(255, 112, 125, 0.65);
          background: rgba(170, 48, 67, 0.35);
          box-shadow: 0 0 18px rgba(255, 85, 105, 0.12);
          transform: translateY(-1px);
        }

        .home-navbar .navbar-logout:active {
          transform: scale(0.96);
        }

        @media (max-width: 1250px) {
          .home-navbar {
            padding: 0 18px !important;
            gap: 10px !important;
          }

          .home-navbar .navbar-actions {
            gap: 8px;
          }

          .home-navbar .navbar-mode {
            padding: 0 10px;
          }

          .home-navbar .navbar-switch {
            padding: 0 11px;
          }

          .home-navbar .navbar-profile {
            padding-right: 8px;
          }

          .home-navbar .navbar-logout {
            padding: 0 12px;
          }
        }

        @media (max-width: 950px) {
          .home-navbar .navbar-mode,
          .home-navbar .navbar-action-divider,
          .home-navbar .navbar-switch {
            display: none;
          }

          .home-navbar .navbar-profile-details,
          .home-navbar .navbar-profile-chevron {
            display: none;
          }

          .home-navbar .navbar-profile {
            min-height: 48px;
            padding: 3px;
          }
        }

        @media (max-width: 760px) {
          .home-navbar {
            height: 80px !important;
            min-height: 80px !important;
            padding: 0 13px !important;
            gap: 10px !important;
          }

          .home-navbar .navbar-brand {
            gap: 9px;
          }

          .home-navbar .navbar-menu {
            width: 40px;
            height: 40px;
            border-radius: 12px;
          }

          .home-navbar .navbar-brand-mark {
            width: 39px;
            height: 39px;
            border-radius: 12px;
          }

          .home-navbar .navbar-brand-mark span {
            font-size: 25px;
          }

          .home-navbar .navbar-name {
            font-size: 14px;
            letter-spacing: 1px;
          }

          .home-navbar .navbar-tagline {
            display: none;
          }

          .home-navbar .navbar-actions {
            gap: 7px;
          }

          .home-navbar .navbar-icon-button {
            width: 39px;
            height: 39px;
            border-radius: 12px;
          }

          .home-navbar .navbar-profile {
            min-height: 42px;
            padding: 3px;
            border-radius: 12px;
          }

          .home-navbar .navbar-profile-avatar {
            width: 34px;
            height: 34px;
            border-radius: 10px;
          }

          .home-navbar .navbar-logout {
            width: 39px;
            min-width: 39px;
            min-height: 39px;
            padding: 0;
            border-radius: 12px;
          }

          .home-navbar .navbar-logout span {
            display: none;
          }
        }

        @media (max-width: 380px) {
          .home-navbar .navbar-brand {
            gap: 7px;
          }

          .home-navbar .navbar-name {
            font-size: 12px;
          }

          .home-navbar .navbar-actions {
            gap: 5px;
          }
        }
      `}</style>

      <header className="home-navbar">
        <div className="navbar-brand">
          <button
            type="button"
            className={`navbar-menu ${sidebarOpen ? "active" : ""}`}
            onClick={onMenuClick}
            aria-label={
              sidebarOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            aria-expanded={sidebarOpen}
            title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          >
            {sidebarOpen ? <X size={21} /> : <Menu size={21} />}
          </button>

          <div className="navbar-brand-mark">
            <span>H</span>
            <i />
          </div>

          <div className="navbar-brand-text">
            <span className="navbar-name">HOMEGENIX</span>
            <span className="navbar-tagline">
              HOME SERVICES, REIMAGINED
            </span>
          </div>
        </div>

        <div className="navbar-actions">
          <div className="navbar-mode">
            <span className="navbar-mode-indicator" />
            <span>
              {mode === "worker"
                ? "Worker Workspace"
                : "Customer Workspace"}
            </span>
          </div>

          <div className="navbar-action-divider" />

          <button
            type="button"
            className="navbar-icon-button"
            onClick={onNotificationClick}
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell size={19} />
            <span className="navbar-notification-dot" />
          </button>

          <button
            type="button"
            className="navbar-switch"
            onClick={onSwitchMode}
            title="Switch between customer and worker"
          >
            <ArrowLeftRight size={16} />
            <span>Switch mode</span>
          </button>

          <button
            type="button"
            className="navbar-profile"
            onClick={onProfileClick}
            title="Open profile"
          >
            <span className="navbar-profile-avatar">
              {user?.photo && typeof user.photo === "string" ? (
                <img src={user.photo} alt="" />
              ) : (
                <UserRound size={19} />
              )}
            </span>

            <span className="navbar-profile-details">
              <strong>{displayName}</strong>
              <small>
                {mode === "worker" ? "Service Partner" : "Customer"}
              </small>
            </span>

            <ChevronDown
              size={15}
              className="navbar-profile-chevron"
            />
          </button>

          <button
            type="button"
            className="navbar-logout"
            onClick={handleLogout}
            aria-label="Logout"
            title="Logout from HOMEGENIX"
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </header>
    </>
  );
}
