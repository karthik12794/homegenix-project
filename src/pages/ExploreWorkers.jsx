
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Search,
  Users,
  SlidersHorizontal,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";

import { workers } from "../data/workers";
import WorkerCard from "../components/WorkerCard";
import BookingModal from "../components/BookingModal";
import LocationFilter from "../components/LocationFilter";
import { useApp } from "../context/AppContext";

export default function ExploreWorkers() {
  const navigate = useNavigate();

  const {
    user,
    addBooking,
    addNotification,
  } = useApp();

  const [search, setSearch] = useState("");
  const [distance, setDistance] = useState("all");
  const [selectedWorker, setSelectedWorker] = useState(null);

  // FILTER AVAILABLE WORKERS
  const filteredWorkers = useMemo(() => {
    const query = search.toLowerCase().trim();

    return workers.filter((worker) => {
      const matchesSearch =
        worker.name.toLowerCase().includes(query) ||
        worker.profession.toLowerCase().includes(query) ||
        (worker.location || "").toLowerCase().includes(query);

      const matchesDistance =
        distance === "all" ||
        Number(worker.distance || 0) <= Number(distance);

      return (
        matchesSearch &&
        matchesDistance &&
        worker.available
      );
    });
  }, [search, distance]);

  // CREATE BROADCAST BOOKING
  const submitBooking = (data) => {
    if (!selectedWorker) return;

    const selectedProfession =
      selectedWorker.profession.trim().toLowerCase();

    // Find every available worker in the selected profession.
    const matchingWorkers = workers.filter((worker) => {
      return (
        worker.available &&
        worker.profession.trim().toLowerCase() ===
          selectedProfession
      );
    });

    if (matchingWorkers.length === 0) {
      return;
    }

    // Do not assign the booking to one worker.
    // Every matching worker can see and accept this request.
    const bookingData = {
      ...data,

      service: selectedWorker.profession,

      customer:
        user?.name || user?.username || "Customer",

      userId: user?.id || user?.username || null,

      worker: null,
      workerId: null,

      status: "REQUESTED",

      amount: Number(data.amount || 0),
      tip: Number(data.tip || 0),

      lastRejectedBy: null,

      notifiedWorkerIds: matchingWorkers.map(
        (worker) => worker.id
      ),

      createdAt: new Date().toISOString(),
    };

    addBooking(bookingData);

    addNotification(
      "Booking request submitted",
      `Your ${selectedWorker.profession} request has been sent to ${matchingWorkers.length} matching available professionals. The first professional to accept gets the job.`
    );

    setSelectedWorker(null);
  };

  return (
    <div className="standalone-page">

      {/* BACK BUTTON */}

      <button
        type="button"
        className="back-button"
        onClick={() => navigate("/user")}
      >
        <ArrowLeft size={18} />
        Back to Dashboard
      </button>

      {/* PAGE HEADING */}

      <div className="page-heading">

        <span className="eyebrow">
          FIND YOUR PROFESSIONAL
        </span>

        <h1>Explore Workers</h1>

        <p>
          Discover available professionals for your home.
          Find the right expert for your next service.
        </p>

      </div>

      {/* SEARCH AND FILTER */}

      <div className="explore-toolbar">

        <div className="search-box">

          <Search size={19} />

          <input
            type="text"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search by name, profession or location..."
            aria-label="Search workers"
          />

          {search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}

        </div>

        <LocationFilter
          value={distance}
          onChange={setDistance}
        />

      </div>

      {/* WORKER COUNT */}

      <div className="section-heading">

        <div>

          <h2>Available Professionals</h2>

          <p>
            {filteredWorkers.length} professionals available
          </p>

        </div>

        <Users size={22} />

      </div>

      {/* BROADCAST BOOKING EXPLANATION */}

      <div className="empty-state">
        <SlidersHorizontal size={22} />

        <p>
          Booking requests are shared with all available
          professionals matching the selected service.
          The first professional to accept receives the job.
        </p>
      </div>

      {/* WORKER GRID */}

      <AnimatePresence mode="wait">

        {filteredWorkers.length > 0 ? (

          <motion.div
            key="workers"
            className="workers-grid"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
          >

            {filteredWorkers.map((worker, index) => (

              <motion.div
                key={worker.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: index * 0.05,
                }}
              >

                <WorkerCard
                  worker={worker}
                  onBook={() => setSelectedWorker(worker)}
                />

              </motion.div>

            ))}

          </motion.div>

        ) : (

          <motion.div
            key="empty"
            className="empty-state"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
          >

            <Search size={32} />

            <h3>No matching workers found</h3>

            <p>
              Try another search or increase your distance limit.
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={() => {
                setSearch("");
                setDistance("all");
              }}
            >
              Clear Filters
            </button>

          </motion.div>

        )}

      </AnimatePresence>

      {/* BOOKING MODAL */}

      {selectedWorker && (

        <BookingModal
          service={{
            name: selectedWorker.profession,
          }}
          onClose={() => setSelectedWorker(null)}
          onSubmit={submitBooking}
        />

      )}

    </div>
  );
}
