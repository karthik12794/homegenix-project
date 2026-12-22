console.log("HOMEGENIX EXPLORE FILE IS LOADING");
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Search,
  Users,
  SlidersHorizontal,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";

import { workers as demoWorkers } from "../data/workers";
import { supabase } from "../lib/supabase";

import WorkerCard from "../components/WorkerCard";
import BookingModal from "../components/BookingModal";
import LocationFilter from "../components/LocationFilter";
import { useApp } from "../context/AppContext";

export default function ExploreWorkers() {
  console.log("HOMEGENIX: ExploreWorkers component rendered");
  console.log("HOMEGENIX: ExploreWorkers component loaded");

  const navigate = useNavigate();

  const { user, addBooking, addNotification } = useApp();

  const [search, setSearch] = useState("");
  const [distance, setDistance] = useState("all");
  const [selectedWorker, setSelectedWorker] = useState(null);

  const [databaseWorkers, setDatabaseWorkers] = useState([]);
  const [loadingWorkers, setLoadingWorkers] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // =====================================================
  // FETCH ALL REGISTERED WORKERS FROM SUPABASE
  // =====================================================

  useEffect(() => {
    console.log("HOMEGENIX: Worker fetching useEffect started");

    let cancelled = false;

    const fetchDatabaseWorkers = async () => {
      setLoadingWorkers(true);
      setFetchError("");

      try {
        const {
          data: { user: authenticatedUser },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) {
          throw authError;
        }

        console.log(
          "HOMEGENIX: Authenticated user:",
          authenticatedUser?.id
        );

        if (!authenticatedUser) {
          throw new Error(
            "No authenticated Supabase user found. Please log in again."
          );
        }

        // Fetch every registered worker profile.
        // Do not filter by the current user's ID.
        const { data, error } = await supabase
          .from("worker_profiles")
          .select("*")
          .order("created_at", { ascending: false });

        if (error) {
          throw error;
        }

        if (cancelled) return;

        console.log("HOMEGENIX: Raw Supabase profiles:", data);
        console.log(
          "HOMEGENIX: Supabase profile count:",
          data?.length || 0
        );

        const formattedWorkers = (data || []).map((profile) => ({
          id: profile.id,
          userId: profile.user_id,

          name: profile.name || "HOMEGENIX Professional",
          profession:
            profile.profession || "Home Service Professional",

          experience: Number(profile.experience) || 0,

          description:
            profile.description ||
            "Reliable home service professional.",

          location: profile.location || "Nearby",
          phone: profile.phone || "",
          photo: profile.photo || "",
          qrImage: profile.qr_image || "",

          available: profile.available ?? true,

          rating: Number(profile.rating) || 0,
          completedJobs: Number(profile.completed_jobs) || 0,

          // Database profiles do not yet have calculated distances.
          distance: 0,

          storageSource: "supabase",
        }));

        setDatabaseWorkers(formattedWorkers);
        setLastUpdated(new Date());

        console.log(
          "HOMEGENIX: Formatted database workers:",
          formattedWorkers
        );

        console.log(
          "HOMEGENIX: Ramu profile:",
          formattedWorkers.find(
            (worker) =>
              String(worker.name).trim().toLowerCase() === "ramu"
          )
        );
      } catch (error) {
        console.error(
          "HOMEGENIX: Worker profile fetch failed:",
          error
        );

        if (!cancelled) {
          setFetchError(
            error.message || "Unable to load worker profiles."
          );
          setDatabaseWorkers([]);
        }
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
  }, [user?.id, refreshKey]);

  // =====================================================
  // COMBINE DEMO WORKERS AND SUPABASE WORKERS
  // =====================================================

  const allWorkers = useMemo(() => {
    const uniqueWorkers = new Map();

    // Add demo workers first.
    demoWorkers.forEach((worker) => {
      const identity = worker.userId
        ? `user-${worker.userId}`
        : `demo-${worker.id}`;

      uniqueWorkers.set(identity, worker);
    });

    // Add database profiles.
    // A registered profile replaces a demo entry only
    // when both belong to the same user.
    databaseWorkers.forEach((worker) => {
      const identity = worker.userId
        ? `user-${worker.userId}`
        : `database-${worker.id}`;

      uniqueWorkers.set(identity, worker);
    });

    return Array.from(uniqueWorkers.values());
  }, [databaseWorkers]);

  // =====================================================
  // FILTER AVAILABLE WORKERS
  // =====================================================

  const filteredWorkers = useMemo(() => {
    const query = search.trim().toLowerCase();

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

      const isAvailable = worker.available !== false;

      return (
        matchesSearch &&
        matchesDistance &&
        isAvailable
      );
    });
  }, [allWorkers, search, distance]);

  // =====================================================
  // REFRESH WORKERS
  // =====================================================

  const refreshWorkers = () => {
    setRefreshKey((current) => current + 1);
  };

  // =====================================================
  // CREATE BROADCAST BOOKING
  // =====================================================

  const submitBooking = (data) => {
    if (!selectedWorker) return;

    const selectedProfession = String(
      selectedWorker.profession || ""
    )
      .trim()
      .toLowerCase();

    const matchingWorkers = allWorkers.filter((worker) => {
      const profession = String(worker.profession || "")
        .trim()
        .toLowerCase();

      return (
        worker.available !== false &&
        profession === selectedProfession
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

  // =====================================================
  // PAGE UI
  // =====================================================

  return (
    <div className="standalone-page">

      <button
        type="button"
        className="back-button"
        onClick={() => navigate("/user")}
      >
        <ArrowLeft size={18} />
        Back to Dashboard
      </button>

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
            onChange={(event) => setSearch(event.target.value)}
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

          {!loadingWorkers && (
            <small>
              {databaseWorkers.length} registered profiles from Supabase
              {" · "}
              {demoWorkers.length} demo profiles
            </small>
          )}
        </div>

        <button
          type="button"
          onClick={refreshWorkers}
          disabled={loadingWorkers}
          title="Refresh worker list"
          style={{
            border: "none",
            background: "transparent",
            cursor: loadingWorkers ? "not-allowed" : "pointer",
            color: "inherit",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <RefreshCw
            size={20}
            style={{
              animation: loadingWorkers
                ? "spin 1s linear infinite"
                : "none",
            }}
          />
          Refresh
        </button>
      </div>

      {/* FETCH ERROR */}

      {fetchError && (
        <div
          className="empty-state"
          style={{
            border: "1px solid #ef4444",
            color: "#b91c1c",
            marginBottom: "20px",
          }}
        >
          <AlertCircle size={22} />

          <h3>Unable to load registered workers</h3>

          <p>{fetchError}</p>

          <button
            type="button"
            className="primary-button"
            onClick={refreshWorkers}
          >
            Try Again
          </button>
        </div>
      )}

      {/* BOOKING INFORMATION */}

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
            <p>
              Please wait while we find available workers.
            </p>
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
                key={
                  worker.userId
                    ? `user-${worker.userId}`
                    : `${worker.storageSource || "demo"}-${worker.id}`
                }
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: Math.min(index * 0.03, 0.3),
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

      {/* LAST UPDATED */}

      {lastUpdated && (
        <p
          style={{
            fontSize: "12px",
            opacity: 0.65,
            textAlign: "right",
            marginTop: "16px",
          }}
        >
          Last updated: {lastUpdated.toLocaleTimeString()}
        </p>
      )}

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
