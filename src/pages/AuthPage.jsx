
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  X,
  LockKeyhole,
  UserRound,
  ShieldCheck,
  UserCog,
  KeyRound,
  Eye,
  EyeOff,
  Mail,
} from "lucide-react";

import SignupModal from "../components/SignupModal";
import { useApp } from "../context/useApp";

function AuthPage() {
  const navigate = useNavigate();

  const {
  loginAccount,
  loginAdmin,
  adminLoading,
  resetPassword,
  setMode,
} = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loginLoading, setLoginLoading] = useState(false);

  const [signupOpen, setSignupOpen] = useState(false);

  const [adminOpen, setAdminOpen] = useState(false);
  const [adminName, setAdminName] = useState("");
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminErrors, setAdminErrors] = useState({});

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotErrors, setForgotErrors] = useState({});
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);

  const [noticeOpen, setNoticeOpen] = useState(false);
  const [message, setMessage] = useState("");

  const showNotice = (text) => {
    setMessage(text);
    setNoticeOpen(true);
  };

  // =====================================================
  // NORMAL USER LOGIN - SUPABASE EMAIL AUTHENTICATION
  // =====================================================

  const handleLogin = async (event) => {
    event.preventDefault();

    const newErrors = {};

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      newErrors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!password.trim()) {
      newErrors.password = "Please enter your password.";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    try {
      setLoginLoading(true);

      const result = await loginAccount(cleanEmail, password);

      if (!result?.success) {
        setErrors({
          general:
            result?.message ||
            "Invalid email or password. Please check your details.",
        });
        return;
      }

      setErrors({});
      setMode(null);

      navigate("/mode-selection", { replace: true });
    } catch (error) {
      setErrors({
        general:
          error?.message ||
          "Unable to sign in. Please try again.",
      });
    } finally {
      setLoginLoading(false);
    }
  };

  // =====================================================
  // FORGOT PASSWORD
  // SUPABASE EMAIL RESET LINK
  // =====================================================

  const openForgotPassword = () => {
    setForgotEmail(email.trim());
    setForgotErrors({});
    setForgotSuccess(false);
    setForgotOpen(true);
  };

  const handlePasswordReset = async (event) => {
    event.preventDefault();

    const cleanEmail = forgotEmail.trim().toLowerCase();

    const newErrors = {};

    if (!cleanEmail) {
      newErrors.email = "Please enter your registered email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      newErrors.email = "Please enter a valid email address.";
    }

    setForgotErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    try {
      setForgotLoading(true);

      const result = await resetPassword(cleanEmail);

      if (!result?.success) {
        setForgotErrors({
          general:
            result?.message ||
            "Unable to send the reset link. Please try again.",
        });
        return;
      }

      setForgotErrors({});
      setForgotSuccess(true);
    } catch (error) {
      setForgotErrors({
        general:
          error?.message ||
          "Something went wrong. Please try again.",
      });
    } finally {
      setForgotLoading(false);
    }
  };

  const closeForgotPassword = () => {
    setForgotOpen(false);
    setForgotErrors({});
    setForgotSuccess(false);
    setForgotLoading(false);
  };

  const returnToLogin = () => {
    closeForgotPassword();
    setEmail(forgotEmail.trim().toLowerCase());
    setPassword("");
    setShowPassword(false);
    setErrors({});
  };

  // =====================================================
  // ADMIN LOGIN
  // =====================================================

  const handleAdminLogin = async (event) => {
  event.preventDefault();

  const newErrors = {};

  if (!adminName.trim()) {
    newErrors.name = "Please enter admin name";
  }

  if (!adminUsername.trim()) {
    newErrors.username = "Please enter admin username";
  }

  if (!adminPassword.trim()) {
    newErrors.password = "Please enter admin password";
  }

  setAdminErrors(newErrors);

  if (Object.keys(newErrors).length > 0) return;

  const result = await loginAdmin(
    adminName,
    adminUsername,
    adminPassword
  );

  if (!result.success) {
    showNotice(result.message);
    return;
  }

  setAdminOpen(false);
  setAdminName("");
  setAdminUsername("");
  setAdminPassword("");

  navigate("/admin");
};

  // =====================================================
  // SIGNUP SUCCESS
  // =====================================================

  const handleSignupSuccess = (newEmail) => {
    setSignupOpen(false);

    setEmail((newEmail || "").trim().toLowerCase());
    setPassword("");
    setShowPassword(false);
    setErrors({});

    showNotice(
      "Your account registration has been completed. If email verification is enabled, verify your email before signing in."
    );
  };

  // =====================================================
  // LOGIN FIELD UPDATES
  // =====================================================

  const updateLoginField = (field, value) => {
    if (field === "email") {
      setEmail(value);
    } else {
      setPassword(value);
    }

    setErrors((previous) => ({
      ...previous,
      [field]: "",
      general: "",
    }));
  };

  // =====================================================
  // ADMIN FIELD UPDATES
  // =====================================================

  const updateAdminField = (field, value) => {
    if (field === "name") {
      setAdminName(value);
    } else if (field === "username") {
      setAdminUsername(value);
    } else {
      setAdminPassword(value);
    }

    setAdminErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  const openAdminPopup = () => {
    setAdminErrors({});
    setAdminName("");
    setAdminUsername("");
    setAdminPassword("");
    setAdminOpen(true);
  };

  return (
    <main className="auth-screen">
      <div className="auth-glow glow-one" />
      <div className="auth-glow glow-two" />

      <div className="auth-background-orb auth-orb-one" />
      <div className="auth-background-orb auth-orb-two" />

      {/* MAIN SIGN IN CARD */}
      <motion.div
        className="auth-card auth-card-animated"
        initial={{ opacity: 0, scale: 0.88, y: 25 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{
          duration: 0.8,
          ease: [0.16, 1, 0.3, 1],
        }}
      >
        {/* FOUR-PIECE COMBINING ANIMATION */}
        <div className="auth-animation-pieces">
          <motion.div
            className="auth-piece auth-piece-one"
            initial={{ x: -180, y: -130, opacity: 1 }}
            animate={{ x: 0, y: 0, opacity: 0 }}
            transition={{ duration: 0.85 }}
          />

          <motion.div
            className="auth-piece auth-piece-two"
            initial={{ x: 180, y: -130, opacity: 1 }}
            animate={{ x: 0, y: 0, opacity: 0 }}
            transition={{ duration: 0.85, delay: 0.08 }}
          />

          <motion.div
            className="auth-piece auth-piece-three"
            initial={{ x: -180, y: 130, opacity: 1 }}
            animate={{ x: 0, y: 0, opacity: 0 }}
            transition={{ duration: 0.85, delay: 0.16 }}
          />

          <motion.div
            className="auth-piece auth-piece-four"
            initial={{ x: 180, y: 130, opacity: 1 }}
            animate={{ x: 0, y: 0, opacity: 0 }}
            transition={{ duration: 0.85, delay: 0.24 }}
          />
        </div>

        <motion.div
          className="auth-card-content"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.65 }}
        >
          <div className="brand-mark">H</div>

          <h1 className="brand-title">
            HOME<span>GENIX</span>
          </h1>

          <p className="brand-subtitle">
            EVERY SERVICE. ONE DESTINATION.
          </p>

          <div className="gold-line" />

          <h2>WELCOME BACK</h2>

          <p className="auth-description">
            Your home deserves the best.
          </p>

          <form onSubmit={handleLogin} noValidate>
            {/* EMAIL FIELD */}
            <div className="input-group">
              <Mail />

              <input
                type="email"
                placeholder="Enter email address"
                aria-label="Email address"
                autoComplete="email"
                value={email}
                onChange={(event) =>
                  updateLoginField("email", event.target.value)
                }
              />
            </div>

            {errors.email && (
              <p className="auth-field-error">{errors.email}</p>
            )}

            {/* PASSWORD FIELD */}
            <div className="input-group">
              <LockKeyhole />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                aria-label="Password"
                autoComplete="current-password"
                value={password}
                onChange={(event) =>
                  updateLoginField("password", event.target.value)
                }
                style={{ flex: 1, minWidth: 0 }}
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword((previous) => !previous)
                }
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#8dbce8",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "6px",
                  flexShrink: 0,
                }}
              >
                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>

            {errors.password && (
              <p className="auth-field-error">{errors.password}</p>
            )}

            <div
              style={{
                textAlign: "right",
                marginTop: "8px",
                marginBottom: "12px",
              }}
            >
              <button
                type="button"
                onClick={openForgotPassword}
                style={{
                  background: "none",
                  border: "none",
                  color: "#78c8ff",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: 600,
                  padding: "4px",
                }}
              >
                Forgot Password?
              </button>
            </div>

            {errors.general && (
              <p
                className="auth-field-error"
                style={{
                  textAlign: "center",
                  marginTop: "10px",
                  color: "#ff6b79",
                }}
                role="alert"
              >
                {errors.general}
              </p>
            )}

            <button
              type="submit"
              className="gold-button"
              disabled={loginLoading}
            >
              {loginLoading ? "SIGNING IN..." : "SIGN IN"}
            </button>
          </form>

          <div className="signup-link">
            <span>New to HOMEGENIX?</span>

            <button
              type="button"
              onClick={() => setSignupOpen(true)}
            >
              CREATE NEW ACCOUNT
            </button>
          </div>

          <div className="admin-signin-link">
            <button type="button" onClick={openAdminPopup}>
              <ShieldCheck size={17} />
              LOGIN AS ADMIN
            </button>
          </div>

          <p className="footer-text">
            YOUR HOME. OUR PRIORITY.
          </p>
        </motion.div>
      </motion.div>

      {/* FORGOT PASSWORD POPUP */}
      <AnimatePresence>
        {forgotOpen && (
          <motion.div
            className="popup-overlay"
            style={{ zIndex: 11500 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeForgotPassword}
          >
            <motion.div
              className="signup-popup"
              style={{
                width: "min(500px, 94vw)",
                maxHeight: "90vh",
                overflowY: "auto",
              }}
              initial={{ opacity: 0, scale: 0.75, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 30 }}
              transition={{ type: "spring", stiffness: 150, damping: 20 }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="close-button"
                onClick={closeForgotPassword}
                aria-label="Close forgot password"
              >
                <X />
              </button>

              <div className="admin-icon">
                {forgotSuccess ? (
                  <ShieldCheck size={32} />
                ) : (
                  <KeyRound size={32} />
                )}
              </div>

              {forgotSuccess ? (
                <div className="signup-heading">
                  <h2>CHECK YOUR EMAIL</h2>

                  <p>
                    If an account is registered with this email address,
                    Supabase will send a password reset link.
                  </p>

                  <p
                    style={{
                      fontSize: "13px",
                      marginTop: "12px",
                      color: "#8dbce8",
                      wordBreak: "break-word",
                    }}
                  >
                    {forgotEmail}
                  </p>

                  <button
                    type="button"
                    className="gold-button"
                    style={{ marginTop: "22px" }}
                    onClick={returnToLogin}
                  >
                    BACK TO SIGN IN
                  </button>
                </div>
              ) : (
                <>
                  <div className="signup-heading">
                    <h2>RESET PASSWORD</h2>
                    <p>
                      Enter your registered email address. We will send
                      you a secure password reset link.
                    </p>
                  </div>

                  <form onSubmit={handlePasswordReset} noValidate>
                    <div className="input-group">
                      <Mail />

                      <input
                        type="email"
                        placeholder="Registered email address"
                        aria-label="Registered email address"
                        autoComplete="email"
                        value={forgotEmail}
                        onChange={(event) => {
                          setForgotEmail(event.target.value);

                          setForgotErrors((previous) => ({
                            ...previous,
                            email: "",
                            general: "",
                          }));
                        }}
                      />
                    </div>

                    {forgotErrors.email && (
                      <p className="auth-field-error">
                        {forgotErrors.email}
                      </p>
                    )}

                    {forgotErrors.general && (
                      <p
                        className="auth-field-error"
                        role="alert"
                        style={{
                          color: "#ff6b79",
                          marginTop: "12px",
                        }}
                      >
                        {forgotErrors.general}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="gold-button"
                      style={{ marginTop: "20px" }}
                      disabled={forgotLoading}
                    >
                      {forgotLoading
                        ? "SENDING..."
                        : "SEND RESET LINK"}
                    </button>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADMIN LOGIN POPUP */}
      <AnimatePresence>
        {adminOpen && (
          <motion.div
            className="popup-overlay"
            style={{ zIndex: 11000 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAdminOpen(false)}
          >
            <motion.div
              className="signup-popup admin-popup"
              initial={{
                opacity: 0,
                scale: 0.5,
                x: 150,
                y: -80,
                rotate: 7,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                x: 0,
                y: 0,
                rotate: 0,
              }}
              exit={{ opacity: 0, scale: 0.7, y: 50 }}
              transition={{
                type: "spring",
                stiffness: 150,
                damping: 18,
              }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="close-button"
                onClick={() => setAdminOpen(false)}
                aria-label="Close admin login"
              >
                <X />
              </button>

              <div className="admin-icon">
                <ShieldCheck size={32} />
              </div>

              <div className="signup-heading">
                <h2>ADMIN ACCESS</h2>
                <p>Authorized personnel only.</p>
              </div>

              <form onSubmit={handleAdminLogin} noValidate>
                <div className="input-group">
                  <UserCog />

                  <input
                    type="text"
                    placeholder="Enter admin name"
                    aria-label="Admin name"
                    value={adminName}
                    onChange={(event) =>
                      updateAdminField("name", event.target.value)
                    }
                  />
                </div>

                {adminErrors.name && (
                  <p className="auth-field-error">{adminErrors.name}</p>
                )}

                <div className="input-group">
                  <UserRound />

                  <input
                    type="text"
                    placeholder="Admin username"
                    aria-label="Admin username"
                    autoComplete="username"
                    value={adminUsername}
                    onChange={(event) =>
                      updateAdminField("username", event.target.value)
                    }
                  />
                </div>

                {adminErrors.username && (
                  <p className="auth-field-error">
                    {adminErrors.username}
                  </p>
                )}

                <div className="input-group">
                  <LockKeyhole />

                  <input
                    type="password"
                    placeholder="Enter admin password"
                    aria-label="Admin password"
                    autoComplete="current-password"
                    value={adminPassword}
                    onChange={(event) =>
                      updateAdminField("password", event.target.value)
                    }
                  />
                </div>

                {adminErrors.password && (
                  <p className="auth-field-error">
                    {adminErrors.password}
                  </p>
                )}

                <button type="submit" className="gold-button">
                  ADMIN LOGIN
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NOTICE POPUP */}
      <AnimatePresence>
        {noticeOpen && (
          <motion.div
            className="popup-overlay"
            style={{ zIndex: 12000 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setNoticeOpen(false)}
          >
            <motion.div
              className="message-popup"
              initial={{ opacity: 0, scale: 0.7, y: 35 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="close-button"
                onClick={() => setNoticeOpen(false)}
                aria-label="Close notice"
              >
                <X />
              </button>

              <div className="popup-icon">!</div>

              <h3>NOTICE</h3>

              <p>{message}</p>

              <button
                type="button"
                className="gold-button"
                onClick={() => setNoticeOpen(false)}
              >
                OK
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SIGNUP MODAL */}
      <SignupModal
        isOpen={signupOpen}
        onClose={() => setSignupOpen(false)}
        onSuccess={handleSignupSuccess}
      />
    </main>
  );
}

export default AuthPage;
