
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";

import IntroAnimation from "./components/IntroAnimation";
import AuthPage from "./pages/AuthPage";
import ModeSelection from "./components/ModeSelection";

import UserDashboard from "./pages/UserDashboard";
import WorkerDashboard from "./pages/WorkerDashboard";
import UserProfile from "./pages/UserProfile";
import WorkerProfile from "./pages/WorkerProfile";
import BookingHistory from "./pages/BookingHistory";
import WorkerJobs from "./pages/WorkerJobs";
import WorkerEarnings from "./pages/WorkerEarnings";
import ExploreWorkers from "./pages/ExploreWorkers";
import NotFound from "./pages/NotFound";
import AdminDashboard from "./pages/AdminDashboard";

import { AppProvider } from "./context/AppContext";
import { useApp } from "./context/useApp";

function AppContent() {
  const [showIntro, setShowIntro] = useState(true);

  const {
  user,
  setMode,
  isAdmin,
  adminLoading,
  authLoading,
} = useApp();

  const navigate = useNavigate();
  const location = useLocation();

  // INTRO COMPLETION
  const completeIntro = () => {
    setShowIntro(false);
    navigate("/", { replace: true });
  };

  // USER / WORKER MODE SELECTION
  const handleModeSelect = (selectedMode) => {
    if (selectedMode !== "user" && selectedMode !== "worker") {
      return;
    }

    setMode(selectedMode);

    if (selectedMode === "worker") {
      // Always open worker dashboard.
      // Profile can be opened manually from the dashboard.
      navigate("/worker");
      return;
    }

    navigate("/user");
  };

  return (
    <div className="app">

      {/* INTRO ANIMATION */}
      {showIntro && (
        <IntroAnimation onComplete={completeIntro} />
      )}

      {/* MAIN APPLICATION */}
      {!showIntro && (
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            className="app-page-transition"
            initial={{
              opacity: 0,
              y: 10,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: -8,
            }}
            transition={{
              duration: 0.25,
              ease: "easeOut",
            }}
          >

            <Routes location={location}>

              {/* SIGN IN */}
              <Route
                path="/"
                element={<AuthPage />}
              />
              <Route
  path="/admin"
  element={
    authLoading || adminLoading ? (
      <div>Verifying admin access...</div>
    ) : user && isAdmin ? (
      <AdminDashboard />
    ) : (
      <Navigate to="/" replace />
    )
  }
/>

              {/* MODE SELECTION */}
              <Route
                path="/mode-selection"
                element={
  user && !isAdmin ? (
    <ModeSelection
      onSelect={handleModeSelect}
    />
  ) : (
    <Navigate to={isAdmin ? "/admin" : "/"} replace />
  )
}
              />

              {/* USER DASHBOARD */}
              <Route
                path="/user"
                element={
                  user ? (
                    <UserDashboard />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* USER PROFILE */}
              <Route
                path="/user/profile"
                element={
                  user ? (
                    <UserProfile />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* EXPLORE WORKERS */}
              <Route
                path="/user/workers"
                element={
                  user ? (
                    <ExploreWorkers />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* BOOKING HISTORY */}
              <Route
                path="/user/history"
                element={
                  user ? (
                    <BookingHistory />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* WORKER DASHBOARD */}
              <Route
                path="/worker"
                element={
                  user ? (
                    <WorkerDashboard />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* WORKER PROFILE */}
              <Route
                path="/worker/profile"
                element={
                  user ? (
                    <WorkerProfile />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* WORKER JOBS */}
              <Route
                path="/worker/jobs"
                element={
                  user ? (
                    <WorkerJobs />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* WORKER EARNINGS */}
              <Route
                path="/worker/earnings"
                element={
                  user ? (
                    <WorkerEarnings />
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              {/* PAGE NOT FOUND */}
              <Route
                path="*"
                element={<NotFound />}
              />

            </Routes>

          </motion.div>
        </AnimatePresence>
      )}

    </div>
  );
}

// ROOT APPLICATION
function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
