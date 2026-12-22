
import { useState } from "react";
import { motion } from "framer-motion";

import {
  Star,
  MapPin,
  BriefcaseBusiness,
  Heart,
  CheckCircle2,
  ArrowUpRight,
  Clock3,
} from "lucide-react";

import { useApp } from "../context/AppContext";

export default function WorkerCard({ worker, onBook }) {
  const { favourites, toggleFavourite } = useApp();

  const favourite = favourites.includes(worker.id);

  const [imageFailed, setImageFailed] = useState(false);

  const initials = (worker.name || "HG")
    .split(" ")
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  // Supports commonly used worker photo property names.
  const photoUrl =
    worker.photo ||
    worker.image ||
    worker.avatar ||
    worker.profileImage ||
    worker.profile_photo ||
    "";

  const showPhoto = Boolean(photoUrl) && !imageFailed;

  return (
    <motion.article
      className="hg-worker-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -7 }}
      transition={{ duration: 0.3 }}
    >
      <div className="hg-worker-card-top">
        <span
          className={`hg-worker-availability ${
            worker.available ? "is-available" : "is-unavailable"
          }`}
        >
          <span className="hg-worker-status-dot" />
          {worker.available ? "Available" : "Unavailable"}
        </span>

        <motion.button
          type="button"
          className={`hg-worker-favourite ${
            favourite ? "is-favourite" : ""
          }`}
          whileTap={{ scale: 0.8 }}
          onClick={() => toggleFavourite(worker.id)}
          aria-label={
            favourite ? "Remove from favourites" : "Add to favourites"
          }
        >
          <Heart
            size={19}
            fill={favourite ? "currentColor" : "none"}
          />
        </motion.button>
      </div>

      <div className="hg-worker-profile">
        <div
          className="hg-worker-avatar"
          style={{
            position: "relative",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          {showPhoto && (
            <img
              src={photoUrl}
              alt={`${worker.name || "Worker"} profile`}
              loading="lazy"
              onError={() => setImageFailed(true)}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: "inherit",
              }}
            />
          )}

          {!showPhoto && (
            <span>{initials}</span>
          )}

          <span className="hg-worker-avatar-check">
            <CheckCircle2 size={15} />
          </span>
        </div>

        <div className="hg-worker-identity">
          <h3>{worker.name}</h3>
          <p>{worker.profession}</p>
        </div>
      </div>

      <div className="hg-worker-rating-row">
        <span className="hg-worker-rating">
          <Star size={15} fill="currentColor" />
          {Number(worker.rating || 0).toFixed(1)}
        </span>

        <span className="hg-worker-jobs">
          {worker.completedJobs || 0} jobs completed
        </span>
      </div>

      <p className="hg-worker-description">
        {worker.description || "Reliable home service professional."}
      </p>

      <div className="hg-worker-details">
        <div>
          <BriefcaseBusiness size={16} />
          <span>{worker.experience} years experience</span>
        </div>

        <div>
          <MapPin size={16} />
          <span>{worker.distance} km away</span>
        </div>
      </div>

      <div className="hg-worker-location">
        <MapPin size={13} />
        {worker.location || "Nearby"}
        <span className="hg-worker-location-separator">·</span>
        <Clock3 size={13} />
        {worker.available
          ? "Ready for requests"
          : "Not accepting requests"}
      </div>

      <motion.button
        type="button"
        className="hg-worker-book-button"
        disabled={!worker.available}
        whileHover={worker.available ? { scale: 1.02 } : {}}
        whileTap={worker.available ? { scale: 0.97 } : {}}
        onClick={() => onBook?.(worker)}
      >
        <span>
          {worker.available ? "Book Now" : "Currently Unavailable"}
        </span>

        {worker.available && <ArrowUpRight size={18} />}
      </motion.button>
    </motion.article>
  );
}
