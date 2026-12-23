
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
  ShieldCheck,
} from "lucide-react";

import { useApp } from "../context/useApp";

export default function WorkerCard({ worker, onBook }) {
  const { favourites, toggleFavourite } = useApp();

  const favourite = favourites.includes(worker.id);

  const [imageFailed, setImageFailed] = useState(false);

  // Only real registered Supabase workers can receive bookings.
  const isRegisteredWorker =
    worker.storageSource === "supabase" &&
    Boolean(worker.userId) &&
    Boolean(worker.id);

  const canBook =
    isRegisteredWorker &&
    worker.available === true;

  const initials = (worker.name || "HG")
    .split(" ")
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const photoUrl =
    worker.photo ||
    worker.image ||
    worker.avatar ||
    worker.profileImage ||
    worker.profile_photo ||
    "";

  const showPhoto = Boolean(photoUrl) && !imageFailed;

  const bookingButtonText = !isRegisteredWorker
    ? "Demo Profile"
    : worker.available
      ? "Book Now"
      : "Currently Unavailable";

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
            favourite
              ? "Remove from favourites"
              : "Add to favourites"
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

          {!showPhoto && <span>{initials}</span>}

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
    <div className="worker-rating">
  <Star size={15} fill="currentColor" />
  <span>{Number(worker.rating || 0).toFixed(1)}</span>
  <span>
    ({Number(worker.totalReviews || 0)} reviews)
  </span>
</div>
  </span>

  <span className="hg-worker-review-count">
    ({Number(worker.totalReviews || 0)} reviews)
  </span>

  <span className="hg-worker-jobs">
    {worker.completedJobs || 0} jobs completed
  </span>
</div>

      <p className="hg-worker-description">
        {worker.description ||
          "Reliable home service professional."}
      </p>

      <div className="hg-worker-details">
        <div>
          <BriefcaseBusiness size={16} />
          <span>
            {worker.experience || 0} years experience
          </span>
        </div>

        <div>
          <MapPin size={16} />
          <span>{worker.distance ?? "—"} km away</span>
        </div>
      </div>

      <div className="hg-worker-location">
        <MapPin size={13} />
        {worker.location || "Nearby"}

        <span className="hg-worker-location-separator">
          ·
        </span>

        <Clock3 size={13} />

        {worker.available
          ? "Ready for requests"
          : "Not accepting requests"}
      </div>

      {!isRegisteredWorker && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            marginTop: "10px",
            fontSize: "12px",
            color: "#8b9bb5",
          }}
        >
          <ShieldCheck size={14} />
          <span>Showcase profile · Booking unavailable</span>
        </div>
      )}

      <motion.button
        type="button"
        className="hg-worker-book-button"
        disabled={!canBook}
        whileHover={canBook ? { scale: 1.02 } : {}}
        whileTap={canBook ? { scale: 0.97 } : {}}
        onClick={() => {
          if (!canBook) return;
          onBook?.(worker);
        }}
      >
        <span>{bookingButtonText}</span>

        {canBook && <ArrowUpRight size={18} />}
      </motion.button>
    </motion.article>
  );
}
