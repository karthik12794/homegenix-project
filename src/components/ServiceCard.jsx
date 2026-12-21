
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

export default function ServiceCard({ service, onClick }) {
  return (
    <motion.button
      type="button"
      className="hg-service-card"
      onClick={() => onClick?.(service)}
      whileHover={{ y: -7, scale: 1.025 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 280, damping: 20 }}
    >
      <div className="hg-service-card-top">
        <div className="hg-service-icon">
          {service.icon}
        </div>

        <span className="hg-service-arrow">
          <ArrowUpRight size={19} />
        </span>
      </div>

      <div className="hg-service-card-content">
        <h3>{service.name}</h3>
        <p>{service.description}</p>
      </div>

      <div className="hg-service-card-footer">
        <span>Explore service</span>
        <span className="hg-service-indicator" />
      </div>
    </motion.button>
  );
}
