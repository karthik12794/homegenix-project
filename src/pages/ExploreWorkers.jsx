
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Search,
  Users,
  SlidersHorizontal,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";

import { workers as demoWorkers } from "../data/workers";
import { supabase } from "../lib/supabase";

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

  const [databaseWorkers, setDatabaseWorkers] = useState([]);
  const [loadingWorkers, setLoadingWorkers] = useState(true);

  // =====================================================
  // FETCH NEW WORKER PROFILES FROM SUPABASE
  // =====================================================

  useEffect(() => {
    let cancelled = false;

    const fetchDatabaseWorkers = async () => {
      try {
        setLoadingWorkers(true);

        const {
          data: { user: authenticatedUser },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authenticatedUser) {
          setDatabaseWorkers([]);
          return;
        }

        const { data, error } = await supabase
          .from("worker_profiles")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (cancelled) return;

        const formattedWorkers = (data || []).map((profile) => ({
          id: profile.id,
          userId: profile.user_id,
          name: profile.name || "HOMEGENIX Professional",
          profession: profile.profession || "Home Service Professional",
          experience: Number(profile.experience) || 0,
          description:
            profile.description ||
            "Reliable home service professional.",
          location: profile.location || "Nearby",
          phone: profile.phone || "",
          photo: profile.photo || "",
          qrImage: profile.qr_image || "",
          available: profile.available ?? true,
          rating: 0,
          completedJobs: 0,
          distance: 0,
          storageSource: "supabase",
        }));

        setDatabaseWorkers(formattedWorkers);

        console.log(
          "Supabase worker profiles loaded:",
          formattedWorkers
        );
      } catch (error) {
        console.error(
          "Unable to fetch worker profiles:",
          error
        );
      } finally {
        if (!cancelled) {
          setLoadingWorkers(false);
        }
      }
    };

    fetchDatabaseWorkers();

    return () => {
      cancelled = true;
    };
  }, []);

  // =====================================================
  // COMBINE DEMO WORKERS AND DATABASE WORKERS
  // =====================================================

  const allWorkers = useMemo(() => {
    const combinedWorkers = [
      ...demoWorkers,
      ...databaseWorkers,
    ];

    // Avoid duplicate database profiles.
    const uniqueWorkers = new Map();

    combinedWorkers.forEach((worker) => {
      uniqueWorkers.set(String(worker.id), worker);
    });

    return Array.from(uniqueWorkers.values());
  }, [databaseWorkers]);

  // =====================================================
  // FILTER WORKERS
  // =====================================================

  const filteredWorkers = useMemo(() => {
    const query = search.toLowerCase().trim();

    return allWorkers.filter((worker) => {
      const name = String(worker.name || "").toLowerCase();
      const profession = String(
        worker.profession || ""
      ).toLowerCase();
      const location = String(
        worker.location || ""
      ).toLowerCase();

      const matchesSearch =
        name.includes(query) ||
        profession.includes(query) ||
        location.includes(query);

      const matchesDistance =
        distance === "all" ||
        Number(worker.distance || 0) <= Number(distance);

      return (
        matchesSearch &&
        matchesDistance &&
        worker.available
      );
    });
  }, [allWorkers, search, distance]);

  // =====================================================
  // CREATE BROADCAST BOOKING
  // =====================================================

  const submitBooking = (data) => {
    if (!selectedWorker) return;

    const selectedProfession =
      selectedWorker.profession.trim().toLowerCase();

    // Include both demo workers and Supabase workers.
    const matchingWorkers = allWorkers.filter((worker) => {
      return (
        worker.available &&
        worker.profession.trim().toLowerCase() ===
          selectedProfession
      );
    });

    if (matchingWorkers.length === 0) return;

    const bookingData = {
      ...data,

      service: selectedWorker.profession,

      customer: user?.name || "Customer",
      userId: user?.id || null,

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
            {loadingWorkers
              ? "Loading professionals..."
              : `${filteredWorkers.length} professionals available`}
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

        {loadingWorkers ? (

          <motion.div
            key="loading"
            className="empty-state"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <Users size={28} />
            <h3>Loading professionals</h3>
            <p>Please wait while we find available workers.</p>
          </motion.div>

        ) : filteredWorkers.length > 0 ? (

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
