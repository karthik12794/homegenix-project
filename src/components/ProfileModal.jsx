
import { useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Camera,
  UserRound,
  Phone,
  Mail,
  CalendarDays,
  MapPin,
  Save,
  AlertCircle,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

export default function ProfileModal({ user, onClose, onSave }) {
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    email: user?.email || "",
    dob: user?.dob || "",
    address: user?.address || "",
    photo: user?.photo || "",
  });

  const [preview, setPreview] = useState(
    typeof user?.photo === "string" ? user.photo : ""
  );

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const closeModal = useCallback(() => {
    if (!saving) onClose?.();
  }, [saving, onClose]);

  useEffect(() => {
    setForm({
      name: user?.name || "",
      phone: user?.phone || "",
      email: user?.email || "",
      dob: user?.dob || "",
      address: user?.address || "",
      photo: user?.photo || "",
    });

    setPreview(typeof user?.photo === "string" ? user.photo : "");
    setError("");
  }, [user]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") closeModal();
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [closeModal]);

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Profile photo must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    setForm((previous) => ({
      ...previous,
      photo: file,
    }));

    setPreview(objectUrl);
    setError("");
    event.target.value = "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setError("");

    const cleanedName = form.name.trim();
    const cleanedPhone = form.phone.replace(/[\s-]/g, "");
    const cleanedEmail = form.email.trim();

    if (cleanedName.length < 2) {
      setError("Please enter a valid full name.");
      return;
    }

    if (!/^\+?[0-9]{10,15}$/.test(cleanedPhone)) {
      setError("Enter a valid phone number containing 10–15 digits.");
      return;
    }

    if (
      cleanedEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    if (form.dob) {
      const selectedDate = new Date(`${form.dob}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate > today
      ) {
        setError("Please enter a valid date of birth.");
        return;
      }
    }

    if (typeof onSave !== "function") {
      setError("Profile saving is currently unavailable.");
      return;
    }

    setSaving(true);

    try {
      await onSave({
        ...form,
        name: cleanedName,
        phone: cleanedPhone,
        email: cleanedEmail,
        address: form.address.trim(),
      });

      onClose?.();
    } catch (err) {
      setError(
        err?.message || "Unable to save your profile. Please try again."
      );
      setSaving(false);
    }
  };

  const today = new Date();
  const maxDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  return (
    <AnimatePresence>
      <motion.div
        className="hg-profile-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            closeModal();
          }
        }}
      >
        <motion.div
          className="hg-profile-modal"
          initial={{ opacity: 0, scale: 0.93, y: 35 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 25 }}
          transition={{
            type: "spring",
            stiffness: 180,
            damping: 23,
          }}
        >
          <div className="hg-profile-header">
            <div>
              <span className="hg-profile-eyebrow">
                <Sparkles size={14} />
                PERSONAL ACCOUNT
              </span>

              <h2>Your Profile</h2>

              <p>Keep your HOMEGENIX details up to date.</p>
            </div>

            <button
              type="button"
              className="hg-profile-close"
              onClick={closeModal}
              disabled={saving}
              aria-label="Close profile"
            >
              <X size={20} />
            </button>
          </div>

          <form className="hg-profile-form" onSubmit={handleSubmit}>
            <div className="hg-profile-photo-section">
              <div className="hg-profile-avatar">
                {preview ? (
                  <img src={preview} alt="Profile preview" />
                ) : (
                  <Camera size={34} />
                )}
              </div>

              <div>
                <strong>Profile photograph</strong>
                <p>Image formats supported · Maximum 5 MB</p>

                <label className="hg-profile-upload">
                  <Camera size={16} />
                  Change Photo

                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    disabled={saving}
                    onChange={handlePhoto}
                  />
                </label>
              </div>
            </div>

            <div className="hg-profile-field">
              <label htmlFor="hg-profile-name">
                <UserRound size={16} />
                Full Name
              </label>

              <input
                id="hg-profile-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                maxLength={60}
                autoComplete="name"
                disabled={saving}
                required
              />
            </div>

            <div className="hg-profile-field">
              <label htmlFor="hg-profile-phone">
                <Phone size={16} />
                Phone Number
              </label>

              <input
                id="hg-profile-phone"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
                autoComplete="tel"
                disabled={saving}
                required
              />
            </div>

            <div className="hg-profile-field">
              <label htmlFor="hg-profile-email">
                <Mail size={16} />
                Email Address
              </label>

              <input
                id="hg-profile-email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email address"
                autoComplete="email"
                disabled={saving}
              />
            </div>

            <div className="hg-profile-field">
              <label htmlFor="hg-profile-dob">
                <CalendarDays size={16} />
                Date of Birth
              </label>

              <input
                id="hg-profile-dob"
                name="dob"
                type="date"
                max={maxDate}
                value={form.dob}
                onChange={handleChange}
                disabled={saving}
              />
            </div>

            <div className="hg-profile-field">
              <label htmlFor="hg-profile-address">
                <MapPin size={16} />
                Saved Address
              </label>

              <textarea
                id="hg-profile-address"
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Enter your home address"
                rows={3}
                maxLength={250}
                disabled={saving}
              />
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  className="hg-profile-error"
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="alert"
                >
                  <AlertCircle size={17} />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              className="hg-profile-save"
              whileHover={!saving ? { scale: 1.02 } : {}}
              whileTap={!saving ? { scale: 0.97 } : {}}
              disabled={saving}
            >
              {saving ? (
                "SAVING..."
              ) : (
                <>
                  <Save size={18} />
                  SAVE PROFILE
                </>
              )}
            </motion.button>

            <div className="hg-profile-security-note">
              <ShieldCheck size={15} />
              Your profile information is used for your HOMEGENIX account.
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
