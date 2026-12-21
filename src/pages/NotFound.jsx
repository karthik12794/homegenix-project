
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Home,
  AlertCircle,
  ArrowLeft,
  Compass
} from "lucide-react";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="not-found-page">

      <motion.div
        className="not-found-content"
        initial={{ opacity: 0, y: 35 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        <motion.div
          className="not-found-icon"
          animate={{
            y: [0, -10, 0],
            rotate: [0, 5, -5, 0]
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <AlertCircle size={55} />
        </motion.div>

        <motion.h1
          className="not-found-number"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          404
        </motion.h1>

        <h2>Oops! Lost Your Way?</h2>

        <p>
          The page you're looking for doesn't exist
          or may have been moved.
        </p>

        <div className="not-found-actions">

          <motion.button
            className="primary-button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate("/")}
          >
            <Home size={18} />
            Back to Home
          </motion.button>

          <motion.button
            className="secondary-button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={18} />
            Go Back
          </motion.button>

        </div>

        <div className="not-found-footer">
          <Compass size={16} />
          <span>HOMEGENIX · Your Home, Our Priority</span>
        </div>

      </motion.div>
    </div>
  );
}
