
import { useRef, useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Volume2,
  VolumeX,
  SkipForward,
} from "lucide-react";

function IntroAnimation({ onComplete }) {
  const videoRef = useRef(null);
  const completedRef = useRef(false);
  const completionTimerRef = useRef(null);

  const [muted, setMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [exiting, setExiting] = useState(false);

  const completeIntro = useCallback(() => {
    if (completedRef.current) return;

    completedRef.current = true;
    setExiting(true);

    completionTimerRef.current = setTimeout(() => {
      onComplete?.();
    }, 650);
  }, [onComplete]);

  const toggleSound = async () => {
    const video = videoRef.current;
    if (!video) return;

    try {
      if (muted) {
        video.muted = false;
        await video.play();
        setMuted(false);
      } else {
        video.muted = true;
        setMuted(true);
      }
    } catch (error) {
      video.muted = true;
      setMuted(true);
      console.error("Unable to enable intro sound:", error);
    }
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        completeIntro();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);

      if (completionTimerRef.current) {
        clearTimeout(completionTimerRef.current);
      }
    };
  }, [completeIntro]);

  return (
    <AnimatePresence>
      {!exiting && (
        <motion.div
          className="hg-intro"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.65 }}
          style={{
            position: "fixed",
            inset: 0,
            width: "100vw",
            height: "100vh",
            height: "100dvh",
            overflow: "hidden",
            zIndex: 99999,
            background: "#050914",
          }}
        >
          {/* FULL-SCREEN INTRO VIDEO */}
          {!videoFailed ? (
            <video
              ref={videoRef}
              className="hg-intro-video"
              src="/videos/homegenix-intro.mp4"
              autoPlay
              muted={muted}
              playsInline
              preload="auto"
              disablePictureInPicture
              onEnded={completeIntro}
              onError={() => setVideoFailed(true)}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center center",
                display: "block",
                zIndex: 1,
              }}
            />
          ) : (
            <div
              className="hg-intro-fallback"
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 1,
              }}
            />
          )}

          {/* CINEMATIC LIGHTING */}
          <div className="hg-intro-left-light" />
          <div className="hg-intro-vignette" />

          {/* PREMIUM INTRO CONTROLS */}
          <motion.div
            className="hg-intro-controls"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            style={{
              position: "absolute",
              top: "28px",
              right: "32px",
              left: "auto",
              bottom: "auto",
              zIndex: 100000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "13px",
              opacity: 1,
              visibility: "visible",
              pointerEvents: "auto",
            }}
          >
            {/* SOUND BUTTON */}
            <motion.button
              type="button"
              onClick={toggleSound}
              whileHover={{
                scale: 1.06,
                y: -2,
                boxShadow: "0 0 25px rgba(67, 190, 255, 0.28)",
              }}
              whileTap={{ scale: 0.94 }}
              aria-label={muted ? "Turn sound on" : "Turn sound off"}
              title={muted ? "Turn sound on" : "Turn sound off"}
              style={{
                height: "48px",
                minWidth: "148px",
                padding: "0 17px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "11px",
                borderRadius: "50px",
                cursor: "pointer",
                color: "#eaf8ff",
                background: "rgba(8, 19, 39, 0.78)",
                border: "1px solid rgba(91, 194, 255, 0.48)",
                backdropFilter: "blur(18px)",
                WebkitBackdropFilter: "blur(18px)",
                boxShadow: "0 8px 28px rgba(0, 0, 0, 0.3)",
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "1.5px",
              }}
            >
              <span
                style={{
                  width: "29px",
                  height: "29px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#78d9ff",
                  background: "rgba(61, 177, 255, 0.15)",
                  border: "1px solid rgba(100, 205, 255, 0.3)",
                }}
              >
                {muted ? (
                  <VolumeX size={16} />
                ) : (
                  <Volume2 size={16} />
                )}
              </span>

              <span>{muted ? "SOUND OFF" : "SOUND ON"}</span>

              <span
                style={{
                  width: "7px",
                  height: "7px",
                  borderRadius: "50%",
                  background: muted ? "#78869a" : "#54e6b0",
                  boxShadow: muted
                    ? "none"
                    : "0 0 10px rgba(84, 230, 176, 0.9)",
                }}
              />
            </motion.button>

            {/* SKIP INTRO BUTTON */}
            <motion.button
              type="button"
              onClick={completeIntro}
              whileHover={{
                scale: 1.06,
                y: -2,
                boxShadow: "0 0 30px rgba(126, 93, 255, 0.42)",
              }}
              whileTap={{ scale: 0.94 }}
              aria-label="Skip intro"
              title="Skip intro"
              style={{
                height: "48px",
                minWidth: "155px",
                padding: "0 19px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "13px",
                borderRadius: "50px",
                cursor: "pointer",
                color: "#ffffff",
                background:
                  "linear-gradient(110deg, rgba(91, 65, 220, 0.95), rgba(40, 135, 220, 0.95))",
                border: "1px solid rgba(177, 169, 255, 0.75)",
                boxShadow: "0 7px 25px rgba(76, 76, 220, 0.28)",
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "1.7px",
              }}
            >
              <span>SKIP INTRO</span>

              <motion.span
                animate={{ x: [0, 4, 0] }}
                transition={{
                  duration: 1.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <SkipForward size={17} />
              </motion.span>
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default IntroAnimation;
