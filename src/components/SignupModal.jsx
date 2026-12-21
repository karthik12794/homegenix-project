
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  ShieldCheck,
  Eye,
  EyeOff,
  Sparkles,
  Check,
  ArrowRight,
  Lock,
  Scale,
  AlertTriangle,
} from "lucide-react";
import { useApp } from "../context/AppContext";

const policies = {
  terms: {
    eyebrow: "HOMEGENIX USER AGREEMENT",
    title: "TERMS OF SERVICE",
    intro:
      "Welcome to HOMEGENIX. These terms explain the rules and responsibilities that apply when using our home-services platform.",
    sections: [
      {
        title: "1. Acceptance of Terms",
        content: [
          "By creating an account or using HOMEGENIX, you agree to follow these Terms of Service and applicable laws.",
          "If you do not agree with these terms, do not use the platform.",
          "HOMEGENIX may update these terms when its services, features or legal obligations change. Updated terms should be displayed with their effective date.",
        ],
      },
      {
        title: "2. Account Registration and Accuracy",
        content: [
          "You must provide accurate, current and complete information when creating an account.",
          "Do not impersonate another person, use another person's identity, or create accounts for fraudulent purposes.",
          "You are responsible for maintaining the confidentiality of your login credentials and for activity carried out through your account.",
          "Notify HOMEGENIX if you believe your account has been accessed without permission.",
        ],
      },
      {
        title: "3. Customer Responsibilities",
        content: [
          "Provide accurate service descriptions, addresses, contact details and booking information.",
          "Do not submit fake bookings, misleading requests, or requests intended to harass or deceive workers.",
          "Treat workers respectfully and provide reasonable access to the agreed service location.",
          "Do not demand services that are illegal, unsafe or outside the agreed booking.",
          "Pay the agreed charges through the payment methods supported by the platform.",
        ],
      },
      {
        title: "4. Worker Responsibilities",
        content: [
          "Provide truthful profile information, skills, experience and service descriptions.",
          "Accept only bookings that you are able and willing to complete.",
          "Do not claim qualifications, licences or identity details that you do not possess.",
          "Treat customers and their property respectfully.",
          "Do not request unauthorised payments, misrepresent prices, or collect personal information for unrelated purposes.",
          "Inform customers and the platform promptly about delays, cancellations or service problems.",
        ],
      },
      {
        title: "5. Fraud, Cheating and Prohibited Activities",
        content: [
          "Fake identities, impersonation, fraudulent accounts and deliberate misrepresentation are prohibited.",
          "Fake bookings, false complaints, fabricated reviews and manipulation of ratings are prohibited.",
          "Do not use HOMEGENIX to steal, scam, threaten, harass, blackmail or deceive another person.",
          "Do not attempt to obtain money, services or personal information through false promises.",
          "Do not misuse another person's account, payment details, documents, photographs or contact information.",
          "Do not damage property, misuse access to a customer's home, or engage in unlawful conduct.",
          "Do not interfere with platform operations, attempt unauthorised access, or manipulate booking outcomes.",
        ],
      },
      {
        title: "6. Booking and Service Rules",
        content: [
          "A booking request is not a confirmed appointment until the platform displays its confirmed status.",
          "Where requests are sent to multiple matching workers, the first valid acceptance should be treated as the winning acceptance, subject to the platform's booking logic.",
          "Customers and workers should review the service description, offered amount, timing and location before confirming.",
          "Any changes to the service scope or price should be clearly agreed by both parties.",
          "HOMEGENIX should display booking status and relevant updates accurately.",
        ],
      },
      {
        title: "7. Payments, Cancellations and Refunds",
        content: [
          "All service charges, additional fees and applicable taxes should be communicated clearly before confirmation.",
          "Do not make unauthorised payment requests or misrepresent the amount payable.",
          "Cancellation, refund, rescheduling and dispute requests will be handled according to the applicable platform policy and law.",
          "No cancellation or refund rule in these terms removes consumer rights available under applicable law.",
          "Payment processing and refunds must follow the rules applicable to the payment provider and transaction.",
        ],
      },
      {
        title: "8. Reviews and Complaints",
        content: [
          "Reviews must reflect genuine experiences and must not contain false statements, threats, personal attacks or confidential information.",
          "Do not manipulate ratings, post fake reviews, or offer benefits in exchange for dishonest feedback.",
          "Users may report suspicious accounts, unsafe conduct, payment disputes or service problems through the designated support channel.",
          "HOMEGENIX may review reports and take proportionate action where appropriate.",
        ],
      },
      {
        title: "9. Account Suspension and Termination",
        content: [
          "HOMEGENIX may restrict, suspend or terminate accounts where there is credible evidence of fraud, abuse, serious misconduct, security threats or violations of these terms.",
          "Where appropriate, users may be asked to provide information needed to investigate a complaint.",
          "Actions will be taken subject to applicable law and any required notice or process.",
          "Suspension does not remove any payment, complaint or legal obligations that already exist.",
        ],
      },
      {
        title: "10. Platform Role and Service Limitations",
        content: [
          "HOMEGENIX is intended to help customers and service providers discover and coordinate home services.",
          "The availability of a worker, service or booking may change.",
          "Any identity checks, qualification checks, insurance coverage or background verification must only be claimed when the platform has actually implemented and completed those checks.",
          "Users should independently confirm important service details before allowing work to begin.",
        ],
      },
      {
        title: "11. Intellectual Property",
        content: [
          "HOMEGENIX branding, design, software and original platform content may be protected by intellectual property laws.",
          "Do not copy, misuse or distribute platform material without permission.",
          "Only upload photographs, documents and content that you have the right to use.",
        ],
      },
      {
        title: "12. Applicable Law and Disputes",
        content: [
          "These terms are intended to operate subject to the laws of India.",
          "Users may raise service complaints through the platform's published grievance channel.",
          "Nothing in these terms limits rights or remedies available under applicable consumer protection or other laws.",
        ],
      },
      {
        title: "13. Contact and Grievances",
        content: [
          "For complaints, account concerns, suspected fraud or service disputes, contact the HOMEGENIX support or grievance team using the official contact details published on the platform.",
          "Before public launch, HOMEGENIX must publish its legal business name, business address, customer support details and applicable grievance officer details.",
        ],
      },
    ],
  },

  privacy: {
    eyebrow: "YOUR INFORMATION MATTERS",
    title: "PRIVACY POLICY",
    intro:
      "This policy explains what information HOMEGENIX may collect, why it is used, when it may be shared and what choices users have.",
    sections: [
      {
        title: "1. Information We May Collect",
        content: [
          "Account information: email address, full name and securely managed account credentials.",
          "Contact information: email address and phone number, if provided.",
          "Service information: booking descriptions, selected services, appointment details and communications related to a booking.",
          "Location information: service address or location details supplied for a booking.",
          "Transaction information: payment status, booking amount, refund status and transaction references. Actual payment-card credentials should be handled by an authorised payment provider, not stored unnecessarily by HOMEGENIX.",
          "Technical information: device, browser, usage and diagnostic information where the platform actually collects it.",
        ],
      },
      {
        title: "2. How We Use Information",
        content: [
          "To create and manage user accounts.",
          "To connect customers with suitable service providers.",
          "To process bookings, display booking status and send relevant updates.",
          "To handle customer support, complaints, cancellations and disputes.",
          "To protect accounts, investigate suspected fraud and prevent misuse.",
          "To improve platform performance, reliability and user experience.",
          "To meet applicable legal and regulatory obligations.",
        ],
      },
      {
        title: "3. When Information May Be Shared",
        content: [
          "Relevant booking details may be shared with the selected or matching worker so that the requested service can be provided.",
          "Information may be shared with service providers such as hosting, communication and payment partners when necessary for platform operations.",
          "Information may be disclosed where required by applicable law or a valid legal request.",
          "Information should not be sold to third parties for unrelated purposes.",
          "Only information necessary for the relevant purpose should be shared.",
        ],
      },
      {
        title: "4. Password and Account Security",
        content: [
          "Users should keep their passwords confidential and avoid sharing login credentials.",
          "A production platform should store passwords using secure password hashing rather than plain text.",
          "HOMEGENIX should apply appropriate access controls, security safeguards and monitoring to protect personal information.",
          "No online system can guarantee absolute security. Users should report suspected unauthorised account access promptly.",
        ],
      },
      {
        title: "5. Data Storage and Retention",
        content: [
          "Information should be retained only for as long as necessary for the stated purpose, legal obligations, dispute handling and legitimate operational requirements.",
          "When information is no longer required, it should be securely deleted or anonymised, subject to applicable legal retention requirements.",
          "Actual retention periods should be published once the production system and its storage arrangements are finalised.",
        ],
      },
      {
        title: "6. User Choices and Data Rights",
        content: [
          "Users may request access to information associated with their account, subject to applicable law.",
          "Users may request correction of inaccurate or incomplete information.",
          "Users may request deletion of information where applicable, subject to legal and legitimate retention requirements.",
          "Where processing is based on consent, users may withdraw that consent through an appropriate mechanism.",
          "Users may raise privacy-related questions or complaints through the published contact channel.",
        ],
      },
      {
        title: "7. Cookies and Similar Technologies",
        content: [
          "The platform may use cookies or similar technologies for essential functionality, session management, preferences and analytics if those features are implemented.",
          "Non-essential tracking should be disclosed and handled according to applicable consent requirements.",
          "Users can review browser settings to manage cookies, although disabling essential cookies may affect some features.",
        ],
      },
      {
        title: "8. Children's Privacy",
        content: [
          "HOMEGENIX should not knowingly collect or process children's personal data except in accordance with applicable law and required parental or guardian consent.",
          "Where applicable, age-related safeguards and consent procedures must be implemented before collecting children's personal data.",
        ],
      },
      {
        title: "9. Third-Party Services",
        content: [
          "The platform may rely on third-party services for hosting, payment processing, communication or other features.",
          "Those providers may process information under their own applicable privacy terms and contractual obligations.",
          "Users should review the relevant third-party privacy information when using those services.",
        ],
      },
      {
        title: "10. Changes to This Policy",
        content: [
          "This policy may be updated when platform features, data practices or legal requirements change.",
          "Important changes should be communicated clearly, with an updated effective date.",
          "Where consent is required for a new purpose, it should be obtained through an appropriate affirmative action.",
        ],
      },
      {
        title: "11. Privacy Contact and Grievances",
        content: [
          "For privacy questions, data requests or complaints, contact the HOMEGENIX privacy or grievance contact published on the platform.",
          "Before public launch, insert the actual legal entity name, business address, support email and relevant grievance contact details.",
        ],
      },
    ],
  },
};

function PolicyModal({ type, onClose }) {
  const policy = policies[type];

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <motion.div
      className="hg-policy-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        className="hg-policy-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hg-policy-title"
        initial={{ opacity: 0, y: 35, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 25, scale: 0.97 }}
        transition={{ duration: 0.3 }}
      >
        <header className="hg-policy-header">
          <div className="hg-policy-brand">
            <div className="hg-policy-brand-icon">
              <ShieldCheck size={23} />
            </div>
            <div>
              <strong>HOMEGENIX</strong>
              <span>POLICIES & PROTECTION</span>
            </div>
          </div>

          <button
            type="button"
            className="hg-policy-close"
            onClick={onClose}
            aria-label="Close policy"
          >
            <X size={23} />
          </button>
        </header>

        <div className="hg-policy-scroll">
          <div className="hg-policy-document">
            <span className="hg-policy-eyebrow">{policy.eyebrow}</span>
            <h1 id="hg-policy-title">{policy.title}</h1>
            <p className="hg-policy-intro">{policy.intro}</p>

            <div className="hg-policy-info">
              {type === "terms" ? <Scale size={20} /> : <Lock size={20} />}
              <span>
                {type === "terms"
                  ? "Fair use, safety and accountability for every user."
                  : "Transparency and responsible handling of personal information."}
              </span>
            </div>

            {policy.sections.map((section) => (
              <section className="hg-policy-section" key={section.title}>
                <h2>{section.title}</h2>
                {section.content.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </section>
            ))}

            <div className="hg-policy-disclaimer">
              <AlertTriangle size={19} />
              <p>
                This is a draft policy for the HOMEGENIX project. It must be
                reviewed and completed with the actual business details,
                implemented data practices and applicable legal requirements
                before public launch.
              </p>
            </div>
          </div>
        </div>

        <footer className="hg-policy-footer">
          <span>
            <ShieldCheck size={16} />
            HOMEGENIX USER PROTECTION
          </span>
          <button type="button" onClick={onClose}>
            I UNDERSTAND
            <ArrowRight size={17} />
          </button>
        </footer>
      </motion.div>
    </motion.div>
  );
}

function SignupModal({ isOpen, onClose, onSuccess }) {
  const { registerAccount } = useApp();

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [focusedField, setFocusedField] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [activePolicy, setActivePolicy] = useState(null);

  const resetForm = () => {
    setEmail("");
    setFullName("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError("");
    setAcceptedTerms(false);
    setFocusedField("");
    setSubmitting(false);
    setActivePolicy(null);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose?.();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting && !activePolicy) {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, activePolicy]);

  const getStrength = (value) => {
    if (!value) return { label: "", score: 0 };

    let score = 0;
    if (value.length >= 8) score++;
    if (value.length >= 12) score++;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
    if (/\d/.test(value)) score++;
    if (/[^A-Za-z0-9]/.test(value)) score++;

    if (score <= 1) return { label: "WEAK", score: 1 };
    if (score === 2) return { label: "MEDIUM", score: 2 };
    if (score <= 4) return { label: "STRONG", score: 3 };
    return { label: "EXCELLENT", score: 4 };
  };

  const strength = getStrength(password);

  const passwordChecks = [
    {
      label: "At least 8 characters",
      valid: password.length >= 8,
    },
    {
      label: "One uppercase and lowercase letter",
      valid: /[A-Z]/.test(password) && /[a-z]/.test(password),
    },
    {
      label: "At least one number",
      valid: /\d/.test(password),
    },
    {
      label: "At least one special character",
      valid: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  const isPasswordValid = passwordChecks.every((check) => check.valid);

  const inputClass = (field) =>
    `hg-signup-input ${
      focusedField === field ? "hg-input-focused" : ""
    }`;

  const fieldAnimation = {
    hidden: {
      opacity: 0,
      y: 22,
      filter: "blur(5px)",
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
    },
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    const cleanFullName = fullName.trim();

    if (!cleanEmail || !cleanFullName || !password || !confirmPassword) {
      setError("Please complete all required fields.");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (cleanFullName.length < 3) {
      setError("Please enter your full name.");
      return;
    }

    if (!isPasswordValid) {
      setError(
        "Password must contain 8 characters, uppercase and lowercase letters, a number and a special character."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await registerAccount({
        email: cleanEmail,
        name: cleanFullName,
        password,
      });

      if (!result?.success) {
        throw new Error(
          result?.message || "Unable to create your account."
        );
      }

      await onSuccess?.(cleanEmail, cleanFullName);
      resetForm();
    } catch (err) {
      setError(
        err?.message || "Unable to create your account. Please try again."
      );
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="hg-signup-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !submitting &&
              !activePolicy
            ) {
              handleClose();
            }
          }}
        >
          <div className="hg-unboxing-pieces">
            <motion.div
              className="hg-unbox-piece piece-one"
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              animate={{ x: -260, y: -210, rotate: -45, opacity: 0 }}
              transition={{ duration: 0.85, delay: 0.05 }}
            />
            <motion.div
              className="hg-unbox-piece piece-two"
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              animate={{ x: 260, y: -210, rotate: 45, opacity: 0 }}
              transition={{ duration: 0.85, delay: 0.1 }}
            />
            <motion.div
              className="hg-unbox-piece piece-three"
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              animate={{ x: -260, y: 210, rotate: 45, opacity: 0 }}
              transition={{ duration: 0.85, delay: 0.15 }}
            />
            <motion.div
              className="hg-unbox-piece piece-four"
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              animate={{ x: 260, y: 210, rotate: -45, opacity: 0 }}
              transition={{ duration: 0.85, delay: 0.2 }}
            />
          </div>

          <motion.div
            className="hg-signup-modal"
            initial={{
              opacity: 0,
              scale: 0.35,
              x: 380,
              y: -250,
              rotate: 16,
              filter: "blur(14px)",
            }}
            animate={{
              opacity: 1,
              scale: 1,
              x: 0,
              y: 0,
              rotate: 0,
              filter: "blur(0px)",
            }}
            exit={{
              opacity: 0,
              scale: 0.55,
              x: -250,
              y: 180,
              rotate: -12,
              filter: "blur(10px)",
            }}
            transition={{
              type: "spring",
              stiffness: 115,
              damping: 17,
              mass: 0.9,
            }}
          >
            <div className="hg-signup-glow hg-signup-glow-one" />
            <div className="hg-signup-glow hg-signup-glow-two" />

            <motion.button
              type="button"
              className="hg-signup-close"
              onClick={handleClose}
              disabled={submitting}
              whileHover={{ rotate: 90, scale: 1.1 }}
              whileTap={{ scale: 0.85 }}
              aria-label="Close signup"
            >
              <X size={20} />
            </motion.button>

            <div className="hg-signup-content">
              <motion.div
                className="hg-signup-heading"
                variants={fieldAnimation}
                initial="hidden"
                animate="visible"
                transition={{ delay: 0.35, duration: 0.5 }}
              >
                <div className="hg-signup-icon">
                  <ShieldCheck size={31} />
                  <Sparkles className="hg-signup-sparkle" size={15} />
                </div>

                <span className="hg-signup-eyebrow">
                  JOIN THE HOMEGENIX COMMUNITY
                </span>

                <h2>
                  CREATE YOUR
                  <span> ACCOUNT</span>
                </h2>

                <p>Your smarter home experience begins here.</p>
              </motion.div>

              <form onSubmit={handleSubmit} className="hg-signup-form">
                <motion.div
                  className="hg-signup-field"
                  variants={fieldAnimation}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: 0.45, duration: 0.45 }}
                >
                  <label htmlFor="hg-signup-email">EMAIL ADDRESS</label>
                  <input
                    id="hg-signup-email"
                    className={inputClass("email")}
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    maxLength={254}
                    autoComplete="email"
                    disabled={submitting}
                    onFocus={() => setFocusedField("email")}
                    onBlur={() => setFocusedField("")}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                    }}
                  />
                </motion.div>

                <motion.div
                  className="hg-signup-field"
                  variants={fieldAnimation}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: 0.53, duration: 0.45 }}
                >
                  <label htmlFor="hg-signup-fullname">FULL NAME</label>
                  <input
                    id="hg-signup-fullname"
                    className={inputClass("fullname")}
                    type="text"
                    placeholder="Enter your full name"
                    value={fullName}
                    maxLength={60}
                    autoComplete="name"
                    disabled={submitting}
                    onFocus={() => setFocusedField("fullname")}
                    onBlur={() => setFocusedField("")}
                    onChange={(event) => {
                      setFullName(event.target.value);
                      setError("");
                    }}
                  />
                </motion.div>

                <motion.div
                  className="hg-signup-field"
                  variants={fieldAnimation}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: 0.61, duration: 0.45 }}
                >
                  <label htmlFor="hg-signup-password">CREATE PASSWORD</label>

                  <div className="hg-password-row">
                    <div className={inputClass("password")}>
                      <input
                        id="hg-signup-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Create a strong password"
                        value={password}
                        autoComplete="new-password"
                        disabled={submitting}
                        onFocus={() => setFocusedField("password")}
                        onBlur={() => setFocusedField("")}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          setError("");
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      className="hg-password-toggle"
                      disabled={submitting}
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>

                  <AnimatePresence>
                    {password && (
                      <motion.div
                        className="hg-password-strength"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <div className="hg-strength-heading">
                          <span>PASSWORD STRENGTH</span>
                          <strong className={`hg-strength-${strength.score}`}>
                            {strength.label}
                          </strong>
                        </div>

                        <div className="hg-strength-bars">
                          {[1, 2, 3, 4].map((item) => (
                            <motion.div
                              key={item}
                              className={
                                item <= strength.score
                                  ? `hg-strength-bar active hg-strength-bar-${strength.score}`
                                  : "hg-strength-bar"
                              }
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: 0.25 }}
                            />
                          ))}
                        </div>

                        <div className="hg-password-checks">
                          {passwordChecks.map((check) => (
                            <div
                              key={check.label}
                              className={
                                check.valid
                                  ? "hg-password-check valid"
                                  : "hg-password-check"
                              }
                            >
                              <Check size={13} />
                              <span>{check.label}</span>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>

                <motion.div
                  className="hg-signup-field"
                  variants={fieldAnimation}
                  initial="hidden"
                  animate="visible"
                  transition={{ delay: 0.69, duration: 0.45 }}
                >
                  <label htmlFor="hg-signup-confirm">CONFIRM PASSWORD</label>

                  <div className="hg-password-row">
                    <div className={inputClass("confirm")}>
                      <input
                        id="hg-signup-confirm"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Enter password again"
                        value={confirmPassword}
                        autoComplete="new-password"
                        disabled={submitting}
                        onFocus={() => setFocusedField("confirm")}
                        onBlur={() => setFocusedField("")}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value);
                          setError("");
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      className="hg-password-toggle"
                      disabled={submitting}
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirmation password"
                          : "Show confirmation password"
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={20} />
                      ) : (
                        <Eye size={20} />
                      )}
                    </button>
                  </div>

                  {confirmPassword && (
                    <span
                      className={
                        passwordsMatch
                          ? "hg-password-match success"
                          : "hg-password-match"
                      }
                    >
                      {passwordsMatch
                        ? "Passwords match"
                        : "Passwords do not match"}
                    </span>
                  )}
                </motion.div>

                <motion.div
                  className="hg-signup-terms"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.77 }}
                >
                  <input
                    id="hg-accept-terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    disabled={submitting}
                    onChange={(event) =>
                      setAcceptedTerms(event.target.checked)
                    }
                  />

                  <span className="hg-custom-checkbox">
                    <Check size={12} />
                  </span>

                  <span className="hg-terms-text">
                    I agree to the{" "}
                    <button
                      type="button"
                      className="hg-policy-link"
                      onClick={() => setActivePolicy("terms")}
                    >
                      Terms of Service
                    </button>
                    {" "}and{" "}
                    <button
                      type="button"
                      className="hg-policy-link"
                      onClick={() => setActivePolicy("privacy")}
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </motion.div>

                <AnimatePresence>
                  {error && (
                    <motion.div
                      className="hg-signup-error"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  type="submit"
                  className="hg-signup-submit"
                  disabled={submitting}
                  whileHover={!submitting ? { scale: 1.025 } : {}}
                  whileTap={!submitting ? { scale: 0.97 } : {}}
                >
                  <span>
                    {submitting ? "CREATING ACCOUNT..." : "CREATE MY ACCOUNT"}
                  </span>

                  {submitting ? (
                    <span className="hg-signup-loader" />
                  ) : (
                    <ArrowRight size={19} />
                  )}

                  <Sparkles className="hg-submit-sparkle" size={16} />
                </motion.button>
              </form>

              <div className="hg-signup-footer">
                <ShieldCheck size={15} />
                <span>YOUR EXPERIENCE STARTS WITH HOMEGENIX</span>
              </div>
            </div>
          </motion.div>

          <AnimatePresence>
            {activePolicy && (
              <PolicyModal
                type={activePolicy}
                onClose={() => setActivePolicy(null)}
              />
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default SignupModal;
