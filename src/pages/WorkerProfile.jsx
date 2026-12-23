
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";

import {
  ArrowRight,
  Camera,
  QrCode,
  UserRound,
  Save,
  CheckCircle2,
  Bell,
  BriefcaseBusiness,
  MapPin,
  Award,
  ShieldCheck,
  Clock3,
  Settings,
  Sparkles,
  Plus,
  Repeat2,
  X,
  Star,
} from "lucide-react";

import { useApp } from "../context/useApp";
import WorkerNotifications from "../components/WorkerNotifications";

const initialProfessions = [
  "Electrician",
  "Plumber",
  "Carpenter",
  "AC Repair",
  "Painter",
  "Cleaner",
  "Pest Control",
  "Appliance Repair",
  "RO Service",
  "Washing Machine",
  "Refrigerator",
  "Interior Work",
  "Gardening",
  "House Shifting",
  "Mechanic",
  "Other Services",
];

export default function WorkerProfile() {
  const navigate = useNavigate();

  const {
  user,
  bookings,
  saveWorkerProfile: persistWorkerProfile,
  setMode,
  addNotification,
} = useApp();

  const savedProfile = user?.workerProfile || {};

const workerId = savedProfile.userId || user?.id || null;

const completedJobsCount = useMemo(() => {
  if (!workerId || !Array.isArray(bookings)) return 0;

  return bookings.filter(
    (booking) =>
      Boolean(booking.workerId) &&
      String(booking.workerId) === String(workerId) &&
      ["COMPLETED", "CLOSED"].includes(booking.status)
  ).length;
}, [bookings, workerId]);

  const [professions, setProfessions] = useState(() => {
    const saved = savedProfile.profession;

    return saved && !initialProfessions.includes(saved)
      ? [...initialProfessions, saved]
      : initialProfessions;
  });

  const [newProfession, setNewProfession] = useState("");

  const [form, setForm] = useState({
    name: savedProfile.name || user?.name || "",
    profession: savedProfile.profession || "",
    experience: savedProfile.experience ?? "",
    description: savedProfile.description || "",
    location: savedProfile.location || "",
    phone: savedProfile.phone || user?.phone || "",
  });

  const [photo, setPhoto] = useState(savedProfile.photo || "");
  const [qrImage, setQrImage] = useState(savedProfile.qrImage || "");

  const [saving, setSaving] = useState(false);
  const [availabilitySaving, setAvailabilitySaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfessionInput, setShowProfessionInput] = useState(false);

  const [available, setAvailable] = useState(
    savedProfile.available ?? true
  );

  // Keep the form synchronized when a database profile loads.
  useEffect(() => {
    if (!savedProfile || Object.keys(savedProfile).length === 0) return;

    setForm({
      name: savedProfile.name || user?.name || "",
      profession: savedProfile.profession || "",
      experience: savedProfile.experience ?? "",
      description: savedProfile.description || "",
      location: savedProfile.location || "",
      phone: savedProfile.phone || user?.phone || "",
    });

    setPhoto(savedProfile.photo || "");
    setQrImage(savedProfile.qrImage || "");
    setAvailable(savedProfile.available ?? true);

    if (
      savedProfile.profession &&
      !initialProfessions.includes(savedProfile.profession)
    ) {
      setProfessions((previous) =>
        previous.includes(savedProfile.profession)
          ? previous
          : [...previous, savedProfile.profession]
      );
    }
  }, [savedProfile, user?.name, user?.phone]);

  const completion = useMemo(() => {
    const fields = [
      form.name,
      form.profession,
      form.experience !== "",
      form.description,
      form.location,
      form.phone,
      photo,
    ];

    return Math.round(
      (fields.filter(Boolean).length / fields.length) * 100
    );
  }, [form, photo]);

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setMessage("");
  };

  const uploadImage = (event, setImage) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Image size must be smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setImage(reader.result);
      setError("");
      setMessage("");
    };

    reader.onerror = () => {
      setError("Unable to read the selected image.");
    };

    reader.readAsDataURL(file);
  };

  const addProfession = () => {
    const cleaned = newProfession.trim();

    if (!cleaned) {
      setError("Enter a profession name first.");
      return;
    }

    const existing = professions.find(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    );

    const selected = existing || cleaned;

    if (!existing) {
      setProfessions((previous) => [...previous, cleaned]);
    }

    setForm((previous) => ({
      ...previous,
      profession: selected,
    }));

    setNewProfession("");
    setShowProfessionInput(false);
    setError("");
    setMessage(existing ? "Profession selected." : "New profession added.");
  };

  // SAVE WORKER PROFILE
  const saveWorkerProfile = async (event) => {
    event.preventDefault();

    if (saving) return;

    const cleanName = form.name.trim();
    const cleanPhone = form.phone.trim();
    const cleanLocation = form.location.trim();
    const experience = Number(form.experience);

    if (cleanName.length < 2) {
      setError("Please enter your full name.");
      return;
    }

    const phoneDigits = cleanPhone.replace(/\D/g, "");

    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
      setError("Please enter a valid phone number.");
      return;
    }

    if (!form.profession) {
      setError("Please select your profession.");
      return;
    }

    if (
      form.experience === "" ||
      !Number.isFinite(experience) ||
      experience < 0 ||
      experience > 60
    ) {
      setError("Enter valid experience between 0 and 60 years.");
      return;
    }

    if (!cleanLocation) {
      setError("Please enter your service location.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    const workerProfile = {
      ...savedProfile,
      id: savedProfile.id || user?.id,
      name: cleanName,
      profession: form.profession,
      experience,
      description: form.description.trim(),
      location: cleanLocation,
      phone: cleanPhone,
      photo,
      qrImage,
      available,
    };

    try {
      const result = await persistWorkerProfile(workerProfile);

      // AppContext returns { success, profile, message }.
      if (!result?.success) {
        setError(
          result?.message ||
          "Unable to save your worker profile. Please try again."
        );
        return;
      }

      addNotification(
        "Worker profile updated",
        "Your HOMEGENIX professional profile has been saved successfully.",
        "worker"
      );

      setMessage("Your worker profile was saved successfully.");

      navigate("/worker", { replace: true });
    } catch (saveError) {
      console.error("Worker profile save error:", saveError);

      setError(
        saveError?.message ||
        "Unable to save your worker profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // UPDATE WORKER AVAILABILITY
  const toggleAvailability = async () => {
    if (availabilitySaving) return;

    const nextAvailability = !available;

    const updatedProfile = {
      ...savedProfile,
      id: savedProfile.id || user?.id,
      name: savedProfile.name || user?.name || form.name,
      profession: savedProfile.profession || form.profession,
      experience: savedProfile.experience ?? form.experience,
      description: savedProfile.description || form.description,
      location: savedProfile.location || form.location,
      phone: savedProfile.phone || form.phone,
      photo: savedProfile.photo || photo,
      qrImage: savedProfile.qrImage || qrImage,
      available: nextAvailability,
    };

    setAvailabilitySaving(true);
    setError("");
    setMessage("");

    try {
      const result = await persistWorkerProfile(updatedProfile);

      if (!result?.success) {
        setError(
          result?.message ||
          "Unable to update availability. Please try again."
        );
        return;
      }

      setAvailable(nextAvailability);

      addNotification(
        "Availability updated",
        nextAvailability
          ? "You are now available for service requests."
          : "You are now unavailable for service requests.",
        "worker"
      );

      setMessage(
        nextAvailability
          ? "You are now available."
          : "You are now unavailable."
      );
    } catch (availabilityError) {
      console.error("Availability update error:", availabilityError);

      setError(
        availabilityError?.message ||
        "Unable to update availability. Please try again."
      );
    } finally {
      setAvailabilitySaving(false);
    }
  };

  const switchMode = () => {
    setMode(null);
    navigate("/mode-selection");
  };

  return (
    <div className="hg-worker-profile-page">

      <style>{`
        .hg-worker-profile-page {
          min-height: 100vh;
          padding: 24px 5%;
          background:
            radial-gradient(circle at 10% 5%, rgba(66,153,255,.12), transparent 30%),
            radial-gradient(circle at 90% 85%, rgba(90,120,255,.09), transparent 30%),
            #f3f7fd;
          color: #172b49;
          font-family: inherit;
          box-sizing: border-box;
        }

        .hg-worker-profile-page * {
          box-sizing: border-box;
        }

        .hg-profile-topbar {
          max-width: 1250px;
          margin: 0 auto 25px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          flex-wrap: wrap;
        }

        .hg-profile-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          font-size: 21px;
          font-weight: 900;
          color: #173b70;
        }

        .hg-profile-brand-icon {
          width: 43px;
          height: 43px;
          border-radius: 13px;
          display: grid;
          place-items: center;
          color: white;
          background: linear-gradient(135deg,#2589ef,#5969ee);
          box-shadow: 0 7px 18px rgba(48,111,220,.25);
        }

        .hg-profile-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .hg-profile-action {
          min-height: 42px;
          padding: 0 15px;
          border: 1px solid #dce7f5;
          border-radius: 12px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: #29496e;
          background: white;
          font-weight: 700;
          cursor: pointer;
          transition: .25s ease;
        }

        .hg-profile-action:hover {
          transform: translateY(-3px);
          border-color: #78b7ff;
          box-shadow: 0 7px 18px rgba(50,115,200,.12);
        }

        .hg-profile-action.primary {
          color: white;
          background: linear-gradient(110deg,#268df1,#5269ed);
          border: none;
        }

        .hg-profile-shell {
          max-width: 1250px;
          margin: auto;
        }

        .hg-profile-banner {
          position: relative;
          overflow: hidden;
          border-radius: 25px;
          padding: 34px;
          color: white;
          background:
            radial-gradient(circle at 80% 20%,rgba(112,195,255,.35),transparent 30%),
            linear-gradient(120deg,#102b50,#15518c 55%,#426eea);
          box-shadow: 0 15px 35px rgba(24,69,130,.17);
        }

        .hg-profile-banner:after {
          content: "";
          position: absolute;
          width: 250px;
          height: 250px;
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 50%;
          right: -70px;
          top: -130px;
          box-shadow: 0 0 0 35px rgba(255,255,255,.035),
                      0 0 0 75px rgba(255,255,255,.025);
          pointer-events: none;
        }

        .hg-profile-banner-content {
          position: relative;
          z-index: 1;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 25px;
          flex-wrap: wrap;
        }

        .hg-profile-banner h1 {
          margin: 8px 0;
          font-size: clamp(27px,4vw,39px);
          letter-spacing: -.8px;
        }

        .hg-profile-banner p {
          margin: 0;
          color: #d5eaff;
          line-height: 1.7;
        }

        .hg-profile-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 1.6px;
          color: #9bd7ff;
        }

        .hg-profile-status {
          border: 1px solid rgba(255,255,255,.28);
          background: rgba(255,255,255,.11);
          backdrop-filter: blur(10px);
          color: white;
          border-radius: 15px;
          padding: 15px 19px;
          min-width: 190px;
        }

        .hg-profile-status small {
          display: block;
          margin-bottom: 9px;
          color: #d9edff;
        }

        .hg-status-toggle {
          display: flex;
          align-items: center;
          gap: 10px;
          border: none;
          background: transparent;
          color: white;
          font-weight: 800;
          cursor: pointer;
          padding: 0;
        }

        .hg-status-toggle:disabled {
          opacity: .65;
          cursor: wait;
        }

        .hg-status-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #ffbd62;
          box-shadow: 0 0 12px currentColor;
        }

        .hg-status-dot.active {
          background: #50efa8;
        }

        .hg-profile-stats {
          display: grid;
          grid-template-columns: repeat(4,minmax(0,1fr));
          gap: 16px;
          margin: 22px 0;
        }

        .hg-profile-stat {
          background: white;
          border: 1px solid #e3ebf6;
          border-radius: 17px;
          padding: 19px;
          display: flex;
          align-items: center;
          gap: 13px;
          box-shadow: 0 5px 18px rgba(32,65,110,.035);
          transition: .25s ease;
        }

        .hg-profile-stat:hover {
          transform: translateY(-4px);
          box-shadow: 0 10px 25px rgba(32,65,110,.09);
        }

        .hg-profile-stat-icon {
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          color: #347ee7;
          background: #edf5ff;
          border-radius: 13px;
        }

        .hg-profile-stat span {
          display: block;
          color: #71839c;
          font-size: 12px;
          font-weight: 650;
        }

        .hg-profile-stat strong {
          display: block;
          margin-top: 4px;
          font-size: 19px;
          color: #19385f;
        }

        .hg-profile-columns {
          display: grid;
          grid-template-columns: minmax(0,1.55fr) minmax(270px,.75fr);
          align-items: start;
          gap: 21px;
        }

        .hg-profile-card {
          background: white;
          border: 1px solid #e3ebf6;
          border-radius: 21px;
          padding: 25px;
          margin-bottom: 20px;
          box-shadow: 0 6px 22px rgba(32,65,110,.045);
        }

        .hg-profile-card-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 22px;
        }

        .hg-profile-card-heading > div:first-child {
          width: 41px;
          height: 41px;
          display: grid;
          place-items: center;
          color: #347ee7;
          background: #edf5ff;
          border-radius: 12px;
          flex-shrink: 0;
        }

        .hg-profile-card-heading h2 {
          font-size: 18px;
          margin: 0;
          color: #19385f;
        }

        .hg-profile-card-heading p {
          margin: 4px 0 0;
          font-size: 12px;
          color: #8292a8;
        }

        .hg-profile-photo-area {
          display: flex;
          align-items: center;
          gap: 20px;
          padding: 19px;
          border: 1px solid #e6eef8;
          border-radius: 16px;
          background: #f8fbff;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }

        .hg-profile-avatar {
          width: 100px;
          height: 100px;
          flex-shrink: 0;
          overflow: hidden;
          display: grid;
          place-items: center;
          border-radius: 50%;
          color: #4285df;
          background: #e5f1ff;
          border: 4px solid white;
          box-shadow: 0 4px 15px rgba(40,100,170,.14);
        }

        .hg-profile-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .hg-profile-photo-area h3 {
          margin: 0 0 7px;
          color: #1c3b62;
        }

        .hg-profile-photo-area p {
          margin: 0 0 12px;
          font-size: 12px;
          color: #8392a6;
        }

        .hg-profile-upload {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 10px 14px;
          color: #286bc0;
          background: #eaf3ff;
          border-radius: 10px;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: .2s;
        }

        .hg-profile-upload:hover {
          background: #d9eaff;
          transform: translateY(-2px);
        }

        .hg-profile-form-grid {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 18px;
        }

        .hg-profile-field {
          min-width: 0;
        }

        .hg-profile-field.full {
          grid-column: 1 / -1;
        }

        .hg-profile-field label {
          display: block;
          margin-bottom: 8px;
          color: #344d6c;
          font-size: 12px;
          font-weight: 800;
        }

        .hg-profile-field input,
        .hg-profile-field select,
        .hg-profile-field textarea {
          width: 100%;
          min-width: 0;
          min-height: 46px;
          padding: 12px 14px;
          color: #19385f;
          background: #f9fbfe;
          border: 1px solid #dfe8f3;
          border-radius: 11px;
          outline: none;
          font: inherit;
          font-size: 13px;
          transition: .2s ease;
        }

        .hg-profile-field textarea {
          resize: vertical;
          min-height: 110px;
        }

        .hg-profile-field input:focus,
        .hg-profile-field select:focus,
        .hg-profile-field textarea:focus {
          background: white;
          border-color: #5d9df0;
          box-shadow: 0 0 0 3px rgba(75,145,235,.11);
        }

        .hg-profile-add-row {
          display: flex;
          gap: 9px;
        }

        .hg-profile-add-row input {
          flex: 1;
          min-width: 0;
        }

        .hg-profile-add-button {
          min-width: 46px;
          border: none;
          border-radius: 11px;
          color: white;
          background: #367fdf;
          cursor: pointer;
          display: grid;
          place-items: center;
          transition: .2s ease;
        }

        .hg-profile-add-button:hover {
          background: #245fb7;
          transform: translateY(-2px);
        }

        .hg-profile-side-card {
          background: white;
          border: 1px solid #e3ebf6;
          border-radius: 21px;
          padding: 23px;
          margin-bottom: 20px;
          box-shadow: 0 6px 22px rgba(32,65,110,.045);
        }

        .hg-completion-ring {
          width: 116px;
          height: 116px;
          margin: 15px auto;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: conic-gradient(#3788ee var(--progress),#e9f0f8 0);
          position: relative;
        }

        .hg-completion-ring:before {
          content: "";
          position: absolute;
          inset: 9px;
          border-radius: 50%;
          background: white;
        }

        .hg-completion-ring strong {
          position: relative;
          font-size: 23px;
          color: #204c82;
        }

        .hg-profile-side-card h3 {
          color: #1d3b60;
          font-size: 16px;
          margin: 0 0 8px;
        }

        .hg-profile-side-card p {
          color: #8190a4;
          font-size: 12px;
          line-height: 1.7;
        }

        .hg-profile-tip {
          display: flex;
          align-items: flex-start;
          gap: 11px;
          padding: 13px;
          background: #f1f7ff;
          border-radius: 12px;
          margin-top: 15px;
        }

        .hg-profile-tip svg {
          flex-shrink: 0;
          color: #3985e7;
        }

        .hg-profile-tip span {
          color: #57718f;
          font-size: 12px;
          line-height: 1.6;
        }

        .hg-qr-preview {
          display: block;
          width: 150px;
          height: 150px;
          object-fit: contain;
          margin: 15px auto;
          padding: 8px;
          border: 1px solid #e4ebf5;
          border-radius: 13px;
          background: white;
        }

        .hg-profile-save {
          width: 100%;
          min-height: 51px;
          margin-top: 22px;
          border: none;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          color: white;
          font-size: 14px;
          font-weight: 850;
          background: linear-gradient(110deg,#2588ed,#5869ed);
          box-shadow: 0 7px 18px rgba(56,115,220,.2);
          cursor: pointer;
          transition: .25s;
        }

        .hg-profile-save:hover:not(:disabled) {
          transform: translateY(-3px);
          box-shadow: 0 11px 23px rgba(56,115,220,.3);
        }

        .hg-profile-save:disabled {
          opacity: .65;
          cursor: wait;
        }

        .hg-profile-feedback {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 12px 14px;
          border-radius: 10px;
          font-size: 13px;
          margin-top: 17px;
        }

        .hg-profile-feedback.error {
          color: #b52e43;
          background: #fff0f2;
        }

        .hg-profile-feedback.success {
          color: #147a52;
          background: #eafaf2;
        }

        .hg-profile-page-footer {
          text-align: center;
          color: #8999ae;
          font-size: 11px;
          padding: 20px 0 5px;
        }

        .hg-profile-field select:disabled {
          opacity: 0.55;
          cursor: not-allowed;
          background: #edf2f8;
        }

        .hg-profile-dashboard-stat {
          cursor: pointer;
          border: 1px solid #b9d8ff;
          background: linear-gradient(135deg, #edf6ff, #ffffff);
          font-family: inherit;
        }

        .hg-profile-dashboard-stat:hover {
          transform: translateY(-4px);
          border-color: #438ff0;
          box-shadow: 0 10px 25px rgba(50,115,200,.15);
        }

        .hg-profile-dashboard-stat .hg-profile-stat-icon {
          color: white;
          background: linear-gradient(135deg, #2588ed, #5869ed);
        }

        @media(max-width:900px) {
          .hg-profile-columns {
            grid-template-columns: 1fr;
          }

          .hg-profile-stats {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }
        }

        @media(max-width:600px) {
          .hg-worker-profile-page {
            padding: 15px;
          }

          .hg-profile-banner {
            padding: 24px 20px;
          }

          .hg-profile-card,
          .hg-profile-side-card {
            padding: 18px;
          }

          .hg-profile-form-grid {
            grid-template-columns: 1fr;
          }

          .hg-profile-field.full {
            grid-column: auto;
          }

          .hg-profile-stats {
            gap: 10px;
          }

          .hg-profile-stat {
            padding: 13px;
            gap: 9px;
          }

          .hg-profile-stat-icon {
            width: 35px;
            height: 35px;
          }

          .hg-profile-stat strong {
            font-size: 16px;
          }

          .hg-profile-actions {
            width: 100%;
          }

          .hg-profile-action {
            flex: 1;
            padding: 0 9px;
            font-size: 11px;
          }

          .hg-profile-add-row {
            flex-wrap: wrap;
          }
        }

        @media(prefers-reduced-motion:reduce) {
          .hg-worker-profile-page *,
          .hg-worker-profile-page *:before {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      {/* TOP NAVIGATION */}
      <header className="hg-profile-topbar">
        <div className="hg-profile-brand">
          <div className="hg-profile-brand-icon">
            <Sparkles size={23} />
          </div>
          HOMEGENIX
        </div>

        <div className="hg-profile-actions">
          <button
            type="button"
            className="hg-profile-action"
            onClick={() => setShowNotifications(true)}
          >
            <Bell size={17} />
            Notifications
          </button>

          <button
            type="button"
            className="hg-profile-action"
            onClick={switchMode}
          >
            <Repeat2 size={17} />
            Switch Mode
          </button>
        </div>
      </header>

      <main className="hg-profile-shell">

        {/* HERO */}
        <motion.section
          className="hg-profile-banner"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .45 }}
        >
          <div className="hg-profile-banner-content">
            <div>
              <span className="hg-profile-eyebrow">
                <Sparkles size={13} />
                HOMEGENIX PROFESSIONAL ACCOUNT
              </span>

              <h1>My Worker Profile</h1>

              <p>
                Manage your professional identity and showcase
                your skills to customers.
              </p>
            </div>

            <div className="hg-profile-status">
              <small>Your availability</small>

              <button
                type="button"
                className="hg-status-toggle"
                onClick={toggleAvailability}
                disabled={availabilitySaving}
              >
                <span className={`hg-status-dot ${available ? "active" : ""}`} />
                {availabilitySaving
                  ? "Updating..."
                  : available
                    ? "Available"
                    : "Unavailable"}
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </motion.section>

        {/* STATISTICS */}
        <section className="hg-profile-stats">
          {[
            {
              icon: <BriefcaseBusiness size={20} />,
              label: "Profession",
              value: form.profession || "Not selected",
            },
            {
              icon: <Clock3 size={20} />,
              label: "Experience",
              value:
                form.experience === ""
                  ? "Not added"
                  : `${form.experience} years`,
            },
            {
  icon: <Award size={20} />,
  label: "Completed Jobs",
  value: completedJobsCount,
},
            {
              icon: <Star size={20} />,
              label: "Rating",
              value: savedProfile.rating || "New",
            },
          ].map((item, index) => (
            <motion.div
              key={item.label}
              className="hg-profile-stat"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * .07 }}
            >
              <div className="hg-profile-stat-icon">
                {item.icon}
              </div>

              <div>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            </motion.div>
          ))}

          <motion.button
            type="button"
            className="hg-profile-stat hg-profile-dashboard-stat"
            onClick={() => navigate("/worker")}
            whileHover={{ y: -4 }}
            whileTap={{ scale: .97 }}
            style={{
              width: "100%",
              textAlign: "left",
              fontFamily: "inherit",
            }}
          >
            <div className="hg-profile-stat-icon">
              <ArrowRight size={20} />
            </div>

            <div>
              <span>Return to</span>
              <strong style={{ fontSize: 15 }}>
                Worker Dashboard
              </strong>
            </div>
          </motion.button>
        </section>

        <form onSubmit={saveWorkerProfile}>
          <div className="hg-profile-columns">

            {/* LEFT COLUMN */}
            <div>

              {/* PERSONAL DETAILS */}
              <motion.section
                className="hg-profile-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="hg-profile-card-heading">
                  <div><UserRound size={21} /></div>
                  <div>
                    <h2>Personal Information</h2>
                    <p>Your basic professional account details</p>
                  </div>
                </div>

                <div className="hg-profile-photo-area">
                  <div className="hg-profile-avatar">
                    {photo ? (
                      <img src={photo} alt="Worker profile" />
                    ) : (
                      <UserRound size={43} />
                    )}
                  </div>

                  <div>
                    <h3>Professional Photograph</h3>
                    <p>Use a clear photograph for your worker profile.</p>

                    <label className="hg-profile-upload">
                      <Camera size={16} />
                      Change Photo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden
                        onChange={(event) => uploadImage(event, setPhoto)}
                      />
                    </label>
                  </div>
                </div>

                <div className="hg-profile-form-grid">
                  <div className="hg-profile-field">
                    <label>Full Name *</label>
                    <input
                      name="name"
                      value={form.name}
                      onChange={updateField}
                      placeholder="Enter your full name"
                      required
                    />
                  </div>

                  <div className="hg-profile-field">
                    <label>Phone Number *</label>
                    <input
                      name="phone"
                      type="tel"
                      value={form.phone}
                      onChange={updateField}
                      placeholder="Enter phone number"
                      required
                    />
                  </div>

                  <div className="hg-profile-field full">
                    <label>Service Location *</label>
                    <input
                      name="location"
                      value={form.location}
                      onChange={updateField}
                      placeholder="Your working area or city"
                      required
                    />
                  </div>
                </div>
              </motion.section>

              {/* PROFESSIONAL DETAILS */}
              <motion.section
                className="hg-profile-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: .1 }}
              >
                <div className="hg-profile-card-heading">
                  <div><BriefcaseBusiness size={21} /></div>
                  <div>
                    <h2>Professional Details</h2>
                    <p>Tell customers about your work and expertise</p>
                  </div>
                </div>

                <div className="hg-profile-form-grid">
                  <div className="hg-profile-field full">
                    <label>Choose Your Profession *</label>

                    <select
                      name="profession"
                      value={form.profession}
                      onChange={updateField}
                      required
                      disabled={showProfessionInput}
                    >
                      <option value="">Select your profession</option>

                      {professions.map((profession) => (
                        <option key={profession} value={profession}>
                          {profession}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="hg-profile-field full">
                    <label>Add Another Profession</label>

                    {showProfessionInput ? (
                      <div className="hg-profile-add-row">
                        <input
                          value={newProfession}
                          onChange={(event) =>
                            setNewProfession(event.target.value)
                          }
                          placeholder="Enter profession"
                        />

                        <button
                          type="button"
                          className="hg-profile-add-button"
                          onClick={addProfession}
                          aria-label="Add profession"
                        >
                          <CheckCircle2 size={19} />
                        </button>

                        <button
                          type="button"
                          className="hg-profile-add-button"
                          onClick={() => {
                            setShowProfessionInput(false);
                            setNewProfession("");
                            setError("");
                          }}
                          aria-label="Close"
                        >
                          <X size={19} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="hg-profile-action"
                        onClick={() => setShowProfessionInput(true)}
                      >
                        <Plus size={17} />
                        Add Custom Profession
                      </button>
                    )}
                  </div>

                  <div className="hg-profile-field">
                    <label>Years of Experience *</label>
                    <input
                      name="experience"
                      type="number"
                      min="0"
                      max="60"
                      value={form.experience}
                      onChange={updateField}
                      placeholder="Example: 5"
                      required
                    />
                  </div>

                  <div className="hg-profile-field">
                    <label>Profile Verification</label>
                    <input
                      value="Demo professional profile"
                      disabled
                    />
                  </div>

                  <div className="hg-profile-field full">
                    <label>About Your Work</label>
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={updateField}
                      placeholder="Describe your skills, work experience and specializations..."
                    />
                  </div>
                </div>
              </motion.section>

            </div>

            {/* RIGHT COLUMN */}
            <aside>

              {/* COMPLETION */}
              <motion.section
                className="hg-profile-side-card"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: .15 }}
              >
                <div className="hg-profile-card-heading">
                  <div><ShieldCheck size={20} /></div>
                  <div>
                    <h2>Profile Strength</h2>
                    <p>Complete your professional details</p>
                  </div>
                </div>

                <div
                  className="hg-completion-ring"
                  style={{ "--progress": `${completion}%` }}
                >
                  <strong>{completion}%</strong>
                </div>

                <h3 style={{ textAlign: "center" }}>
                  {completion >= 90
                    ? "Excellent profile!"
                    : completion >= 60
                      ? "Good progress!"
                      : "Complete your profile"}
                </h3>

                <p style={{ textAlign: "center" }}>
                  Adding complete information helps customers
                  understand your professional services.
                </p>

                <div className="hg-profile-tip">
                  <Sparkles size={18} />
                  <span>
                    Add a professional photograph and a detailed
                    description to improve your profile.
                  </span>
                </div>
              </motion.section>

              {/* PAYMENT QR */}
              <motion.section
                className="hg-profile-side-card"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: .22 }}
              >
                <div className="hg-profile-card-heading">
                  <div><QrCode size={20} /></div>
                  <div>
                    <h2>Payment QR Code</h2>
                    <p>Upload your preferred payment QR image</p>
                  </div>
                </div>

                {qrImage ? (
                  <img
                    src={qrImage}
                    alt="Payment QR"
                    className="hg-qr-preview"
                  />
                ) : (
                  <div
                    style={{
                      minHeight: 130,
                      display: "grid",
                      placeItems: "center",
                      color: "#9aabc0",
                      background: "#f7faff",
                      border: "1px dashed #cbd9eb",
                      borderRadius: 14,
                    }}
                  >
                    <div style={{ textAlign: "center" }}>
                      <QrCode size={35} />
                      <p>No QR image uploaded</p>
                    </div>
                  </div>
                )}

                <label
                  className="hg-profile-upload"
                  style={{
                    justifyContent: "center",
                    width: "100%",
                    marginTop: 15,
                  }}
                >
                  <Camera size={16} />
                  {qrImage ? "Change QR Code" : "Upload QR Code"}

                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(event) => uploadImage(event, setQrImage)}
                  />
                </label>

                <p>
                  PNG, JPG or WEBP. Maximum file size: 2 MB.
                </p>
              </motion.section>

              {/* ACCOUNT INFORMATION */}
              <motion.section
                className="hg-profile-side-card"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: .28 }}
              >
                <div className="hg-profile-card-heading">
                  <div><Settings size={20} /></div>
                  <div>
                    <h2>Account Information</h2>
                    <p>Your worker account settings</p>
                  </div>
                </div>

                <div className="hg-profile-tip">
                  <ShieldCheck size={18} />
                  <span>
                    Your worker profile information is saved
                    through your HOMEGENIX application context.
                  </span>
                </div>

                <div className="hg-profile-tip">
                  <MapPin size={18} />
                  <span>
                    Your service location helps customers
                    understand your working area.
                  </span>
                </div>
              </motion.section>

            </aside>
          </div>

          {/* FORM FEEDBACK */}
          <AnimatePresence>
            {error && (
              <motion.div
                className="hg-profile-feedback error"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <X size={18} />
                {error}
              </motion.div>
            )}

            {message && (
              <motion.div
                className="hg-profile-feedback success"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <CheckCircle2 size={18} />
                {message}
              </motion.div>
            )}
          </AnimatePresence>

          {/* SAVE PROFILE */}
          <motion.button
            type="submit"
            className="hg-profile-save"
            disabled={saving || availabilitySaving}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: .98 }}
          >
            <Save size={19} />
            {saving ? "Saving Profile..." : "Save Worker Profile"}
            <ArrowRight size={18} />
          </motion.button>
        </form>

        <footer className="hg-profile-page-footer">
          HOMEGENIX · Your home, our priority.
        </footer>

      </main>

      {/* NOTIFICATION PANEL */}
      <AnimatePresence>
        {showNotifications && (
          <NotificationPanel
            mode="worker"
            onClose={() => setShowNotifications(false)}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
