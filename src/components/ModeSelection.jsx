
import { motion } from "framer-motion";
import {
  UserRound,
  BriefcaseBusiness,
  ArrowRight,
  Home,
  Zap,
  Wrench,
  Sparkles,
  ShieldCheck,
  Star,
  CheckCircle2,
} from "lucide-react";

const services = [
  { Icon: Zap, label: "Electrical" },
  { Icon: Wrench, label: "Plumbing" },
  { Icon: Home, label: "Home care" },
];

export default function ModeSelection({ onSelect }) {
  return (
    <main className="hg-mode-page">
      <div className="hg-mode-background">
        <div className="hg-mode-glow hg-mode-glow-one" />
        <div className="hg-mode-glow hg-mode-glow-two" />
        <div className="hg-mode-grid" />
        <div className="hg-mode-orb hg-mode-orb-one" />
        <div className="hg-mode-orb hg-mode-orb-two" />
      </div>

      <motion.div
        className="hg-mode-content"
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        <motion.header
          className="hg-mode-header"
          initial={{ opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6 }}
        >
          <div className="hg-mode-brand">
            <span className="hg-mode-brand-icon">H</span>
            <span>HOMEGENIX</span>
          </div>

          <div className="hg-mode-secure">
            <ShieldCheck size={15} />
            <span>Your home. Your choice.</span>
          </div>
        </motion.header>

        <section className="hg-mode-intro">
          <motion.div
            className="hg-mode-eyebrow"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
          >
            <Sparkles size={15} />
            <span>WELCOME TO A SMARTER HOME EXPERIENCE</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
          >
            One platform.
            <br />
            <span>Two ways to begin.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
          >
            What brings you to HOMEGENIX today?
            Choose how you want to continue.
          </motion.p>
        </section>

        <section className="hg-mode-cards">
          <motion.button
            type="button"
            className="hg-mode-card hg-mode-user"
            onClick={() => onSelect("user")}
            initial={{ opacity: 0, x: -35 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.65, duration: 0.65 }}
            whileHover={{ y: -9, scale: 1.015 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="hg-mode-card-glow" />

            <div className="hg-mode-card-top">
              <span className="hg-mode-card-label">
                <span className="hg-mode-status-dot" />
                FOR CUSTOMERS
              </span>
              <span className="hg-mode-card-number">01</span>
            </div>

            <div className="hg-mode-visual hg-mode-user-visual">
              <div className="hg-mode-visual-ring ring-one" />
              <div className="hg-mode-visual-ring ring-two" />
              <div className="hg-mode-main-icon">
                <Home size={48} strokeWidth={1.5} />
              </div>

              <div className="hg-mode-float-icon float-left">
                <Zap size={19} />
              </div>
              <div className="hg-mode-float-icon float-right">
                <Wrench size={19} />
              </div>
              <div className="hg-mode-float-icon float-bottom">
                <Sparkles size={18} />
              </div>
            </div>

            <div className="hg-mode-card-info">
              <h2>I'm a Customer</h2>
              <p>
                Find trusted professionals and get your home services
                completed with ease.
              </p>
            </div>

            <div className="hg-mode-service-list">
              {services.map(({ Icon, label }) => (
                <span key={label}>
                  <Icon size={14} />
                  {label}
                </span>
              ))}
            </div>

            <div className="hg-mode-card-action">
              <span>Explore Services</span>
              <span className="hg-mode-arrow">
                <ArrowRight size={19} />
              </span>
            </div>
          </motion.button>

          <motion.button
            type="button"
            className="hg-mode-card hg-mode-worker"
            onClick={() => onSelect("worker")}
            initial={{ opacity: 0, x: 35 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8, duration: 0.65 }}
            whileHover={{ y: -9, scale: 1.015 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="hg-mode-card-glow" />

            <div className="hg-mode-card-top">
              <span className="hg-mode-card-label">
                <span className="hg-mode-status-dot" />
                FOR PROFESSIONALS
              </span>
              <span className="hg-mode-card-number">02</span>
            </div>

            <div className="hg-mode-visual hg-mode-worker-visual">
              <div className="hg-mode-visual-ring ring-one" />
              <div className="hg-mode-visual-ring ring-two" />
              <div className="hg-mode-main-icon">
                <BriefcaseBusiness size={47} strokeWidth={1.5} />
              </div>

              <div className="hg-mode-float-icon float-left">
                <Star size={19} />
              </div>
              <div className="hg-mode-float-icon float-right">
                <CheckCircle2 size={19} />
              </div>
              <div className="hg-mode-float-icon float-bottom">
                <Zap size={18} />
              </div>
            </div>

            <div className="hg-mode-card-info">
              <h2>I'm a Professional</h2>
              <p>
                Receive service requests, connect with customers and
                grow your work opportunities.
              </p>
            </div>

            <div className="hg-mode-worker-benefits">
              <span><CheckCircle2 size={15} /> Manage job requests</span>
              <span><CheckCircle2 size={15} /> Track your earnings</span>
            </div>

            <div className="hg-mode-card-action">
              <span>Open Worker Panel</span>
              <span className="hg-mode-arrow">
                <ArrowRight size={19} />
              </span>
            </div>
          </motion.button>
        </section>

        <motion.footer
          className="hg-mode-footer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1 }}
        >
          <div className="hg-mode-footer-line" />
          <p>
            ONE ACCOUNT <span>·</span> TWO OPPORTUNITIES <span>·</span> YOUR CHOICE
          </p>
          <div className="hg-mode-footer-line" />
        </motion.footer>
      </motion.div>
    </main>
  );
}
