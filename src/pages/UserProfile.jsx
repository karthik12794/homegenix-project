
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import {
  ArrowLeft,
  Camera,
  UserRound,
  Save,
  CheckCircle,
  Phone,
  Mail,
  CalendarDays,
  MapPin,
  Sparkles,
  ShieldCheck,
  User,
} from "lucide-react";

import { useApp } from "../context/AppContext";
import { supabase } from "../lib/supabase";

const BUCKET_NAME = "profile-photos";
const MAX_UPLOAD_SIZE = 48 * 1024;

async function compressProfilePhoto(file) {
  const image = new Image();
  const imageUrl = URL.createObjectURL(file);

  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = imageUrl;
    });

    const canvas = document.createElement("canvas");
    const maxDimension = 500;

    let width = image.naturalWidth;
    let height = image.naturalHeight;

    const scale = Math.min(
      1,
      maxDimension / Math.max(width, height)
    );

    width = Math.round(width * scale);
    height = Math.round(height * scale);

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Unable to process this image.");
    }

    context.drawImage(image, 0, 0, width, height);

    let quality = 0.85;
    let blob = null;

    while (quality >= 0.2) {
      blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", quality);
      });

      if (blob && blob.size <= MAX_UPLOAD_SIZE) {
        return blob;
      }

      quality -= 0.1;
    }

    canvas.width = Math.round(width * 0.7);
    canvas.height = Math.round(height * 0.7);

    context.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.25);
    });

    if (!blob || blob.size > MAX_UPLOAD_SIZE) {
      throw new Error(
        "This photo cannot fit within the 50 KB storage limit. Please choose another photo."
      );
    }

    return blob;
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export default function UserProfile() {
  const navigate = useNavigate();

  const { user, saveUserProfile, addNotification } = useApp();

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    email: user?.email || "",
    dob: user?.dob || "",
    address: user?.address || "",
  });

  const [photo, setPhoto] = useState(user?.photo || "");
  const [photoBlob, setPhotoBlob] = useState(null);

  const [saving, setSaving] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Reload profile fields when authenticated account data changes.
  useEffect(() => {
    setForm({
      name: user?.name || "",
      phone: user?.phone || "",
      email: user?.email || "",
      dob: user?.dob || "",
      address: user?.address || "",
    });

    setPhoto(user?.photo || "");
    setPhotoBlob(null);
    setError("");
    setMessage("");
  }, [
    user?.id,
    user?.name,
    user?.phone,
    user?.email,
    user?.dob,
    user?.address,
    user?.photo,
  ]);

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setMessage("");
  };

  // Compress selected image to fit the existing 50 KB bucket limit.
  const updatePhoto = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Please select an image smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    setCompressing(true);
    setError("");
    setMessage("");

    try {
      const compressedBlob = await compressProfilePhoto(file);
      const previewUrl = URL.createObjectURL(compressedBlob);

      setPhoto((previous) => {
        if (previous?.startsWith("blob:")) {
          URL.revokeObjectURL(previous);
        }

        return previewUrl;
      });

      setPhotoBlob(compressedBlob);
    } catch (err) {
      console.error("Photo compression error:", err);

      setError(
        err.message ||
          "Unable to process this photo. Please try another one."
      );
    } finally {
      setCompressing(false);
      event.target.value = "";
    }
  };

  // Upload the compressed image to the logged-in user's folder.
  const uploadProfilePhoto = async () => {
    if (!photoBlob) return photo;

    if (!user?.id) {
      throw new Error(
        "Please log in again before uploading your photo."
      );
    }

    const filePath = `${user.id}/profile-${Date.now()}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, photoBlob, {
        contentType: "image/jpeg",
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    if (!data?.publicUrl) {
      throw new Error("Unable to get the uploaded photo URL.");
    }

    return data.publicUrl;
  };

  // Save profile permanently in Supabase Auth metadata.
  const saveProfile = async (event) => {
    event.preventDefault();

    if (saving || compressing) return;

    const cleanName = form.name.trim();
    const cleanPhone = form.phone.trim();
    const cleanEmail = form.email.trim();
    const cleanAddress = form.address.trim();

    if (cleanName.length < 2) {
      setError("Please enter your full name.");
      return;
    }

    const phoneDigits = cleanPhone.replace(/\D/g, "");

    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
      setError("Please enter a valid phone number.");
      return;
    }

    if (
      cleanEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    if (form.dob) {
      const selectedDate = new Date(`${form.dob}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate > today) {
        setError("Date of birth cannot be in the future.");
        return;
      }
    }

    if (!user?.id) {
      setError(
        "Your account session is unavailable. Please log in again."
      );
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      let savedPhoto = photo;

      if (photoBlob) {
        savedPhoto = await uploadProfilePhoto();
      }

      const result = await saveUserProfile({
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        dob: form.dob,
        address: cleanAddress,
        photo: savedPhoto || "",
      });

      if (!result?.success) {
        throw new Error(
          result?.message || "Unable to save your profile."
        );
      }

      setPhoto(savedPhoto || "");
      setPhotoBlob(null);

      setForm({
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        dob: form.dob,
        address: cleanAddress,
      });

      addNotification(
        "Profile updated",
        "Your personal profile information has been updated."
      );

      setMessage("Your profile has been saved successfully.");
    } catch (err) {
      console.error("Profile save error:", err);

      setError(
        err?.message ||
          "Unable to update your profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="hg-profile-page">
      <style>{`
        .hg-profile-page {
          min-height: 100vh;
          position: relative;
          isolation: isolate;
          overflow: hidden;
          padding: 35px 24px 70px;
          box-sizing: border-box;
          color: #edf5ff;
          background:
            radial-gradient(ellipse at 12% 15%, rgba(30,112,220,0.17), transparent 35%),
            radial-gradient(ellipse at 90% 75%, rgba(74,91,230,0.13), transparent 35%),
            linear-gradient(145deg, #071426, #0b1a30 55%, #081326);
          font-family: inherit;
        }

        .hg-profile-page *,
        .hg-profile-page *::before,
        .hg-profile-page *::after {
          box-sizing: border-box;
        }

        .hg-profile-glow {
          position: absolute;
          width: 380px;
          height: 380px;
          border-radius: 50%;
          filter: blur(100px);
          opacity: 0.12;
          pointer-events: none;
          z-index: -1;
          background: #258cff;
        }

        .hg-profile-glow.one {
          top: 80px;
          left: -180px;
        }

        .hg-profile-glow.two {
          right: -180px;
          bottom: 30px;
          background: #765dff;
        }

        .hg-profile-back {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          margin: 0 auto 25px;
          padding: 11px 17px;
          border: 1px solid rgba(130,184,255,0.20);
          border-radius: 12px;
          color: #c4ddfa;
          background: rgba(255,255,255,0.045);
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: 0.25s ease;
        }

        .hg-profile-back:hover {
          color: white;
          border-color: rgba(85,169,255,0.6);
          background: rgba(49,126,224,0.17);
          transform: translateX(-4px);
        }

        .hg-profile-wrapper {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
        }

        .hg-profile-heading {
          margin-bottom: 25px;
        }

        .hg-profile-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 9px;
          color: #83caff;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .hg-profile-heading h1 {
          margin: 0;
          color: #f4f8ff;
          font-size: clamp(28px, 4vw, 37px);
          font-weight: 850;
          letter-spacing: -1.2px;
        }

        .hg-profile-heading p {
          margin: 9px 0 0;
          color: #9cb2cd;
          font-size: 14px;
          line-height: 1.7;
        }

        .hg-profile-card {
          display: grid;
          grid-template-columns: 285px minmax(0, 1fr);
          overflow: hidden;
          border: 1px solid rgba(106,171,255,0.22);
          border-radius: 25px;
          background: rgba(13,31,55,0.90);
          box-shadow:
            0 25px 80px rgba(0,0,0,0.32),
            0 0 35px rgba(41,124,255,0.08),
            inset 0 1px rgba(255,255,255,0.04);
          backdrop-filter: blur(18px);
        }

        .hg-profile-sidebar {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 40px 23px;
          border-right: 1px solid rgba(255,255,255,0.08);
          background:
            radial-gradient(circle at 50% 20%, rgba(49,137,255,0.18), transparent 50%),
            linear-gradient(160deg, rgba(27,65,108,0.72), rgba(12,30,53,0.8));
          text-align: center;
        }

        .hg-profile-avatar-wrap {
          position: relative;
          width: 142px;
          height: 142px;
          margin: 12px 0 22px;
        }

        .hg-profile-avatar-ring {
          position: absolute;
          inset: -6px;
          border: 2px solid transparent;
          border-top-color: #69c7ff;
          border-right-color: #477fff;
          border-radius: 50%;
          animation: hgProfileRotate 7s linear infinite;
          box-shadow: 0 0 18px rgba(69,159,255,0.18);
        }

        @keyframes hgProfileRotate {
          to { transform: rotate(360deg); }
        }

        .hg-profile-avatar {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border: 4px solid rgba(255,255,255,0.09);
          border-radius: 50%;
          color: #9bd7ff;
          background: linear-gradient(145deg, #1c4d7d, #192d58);
          box-shadow: 0 12px 35px rgba(0,0,0,0.3);
        }

        .hg-profile-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .hg-profile-camera {
          position: absolute;
          right: -2px;
          bottom: 5px;
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 3px solid #112541;
          border-radius: 50%;
          color: white;
          background: linear-gradient(135deg, #35b9ff, #5369f5);
          box-shadow: 0 0 20px rgba(52,160,255,0.42);
          cursor: pointer;
          transition: 0.25s ease;
        }

        .hg-profile-camera:hover {
          transform: scale(1.12) rotate(-10deg);
          box-shadow: 0 0 27px rgba(52,160,255,0.65);
        }

        .hg-profile-sidebar h2 {
          margin: 0;
          color: #f3f8ff;
          font-size: 21px;
          font-weight: 800;
          overflow-wrap: anywhere;
        }

        .hg-profile-sidebar > p {
          margin: 7px 0 22px;
          color: #91abc9;
          font-size: 12px;
        }

        .hg-profile-account-tag {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 9px 13px;
          border: 1px solid rgba(79,191,255,0.2);
          border-radius: 30px;
          color: #a8dcff;
          background: rgba(52,148,235,0.12);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.7px;
        }

        .hg-profile-account-tag svg {
          color: #69e0b5;
        }

        .hg-profile-photo-hint {
          max-width: 190px;
          margin-top: 22px;
          color: #7795b7;
          font-size: 11px;
          line-height: 1.7;
        }

        .hg-profile-form-area {
          min-width: 0;
          padding: 36px 38px;
        }

        .hg-profile-form-title {
          margin-bottom: 25px;
        }

        .hg-profile-form-title h3 {
          margin: 0;
          color: #f0f6ff;
          font-size: 19px;
          font-weight: 800;
        }

        .hg-profile-form-title p {
          margin: 7px 0 0;
          color: #91a9c6;
          font-size: 12px;
        }

        .hg-profile-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px 17px;
        }

        .hg-profile-field {
          min-width: 0;
        }

        .hg-profile-field.full {
          grid-column: 1 / -1;
        }

        .hg-profile-field label {
          display: flex;
          align-items: center;
          gap: 7px;
          margin-bottom: 9px;
          color: #c8d9ed;
          font-size: 12px;
          font-weight: 700;
        }

        .hg-profile-field label svg {
          color: #75bfff;
        }

        .hg-profile-input-wrap {
          position: relative;
        }

        .hg-profile-input-wrap input,
        .hg-profile-input-wrap textarea {
          width: 100%;
          min-width: 0;
          display: block;
          padding: 13px 14px;
          outline: none;
          border: 1px solid rgba(139,175,219,0.17);
          border-radius: 11px;
          color: #eff7ff;
          background: rgba(5,17,34,0.65);
          font-family: inherit;
          font-size: 13px;
          transition: border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
        }

        .hg-profile-input-wrap input {
          height: 47px;
        }

        .hg-profile-input-wrap textarea {
          min-height: 105px;
          resize: vertical;
          line-height: 1.6;
        }

        .hg-profile-input-wrap input::placeholder,
        .hg-profile-input-wrap textarea::placeholder {
          color: #6f87a5;
        }

        .hg-profile-input-wrap input:focus,
        .hg-profile-input-wrap textarea:focus {
          border-color: #479dff;
          background: rgba(13,39,70,0.85);
          box-shadow: 0 0 0 3px rgba(57,146,255,0.12), 0 0 18px rgba(57,146,255,0.09);
        }

        .hg-profile-input-wrap input[type="date"] {
          color-scheme: dark;
        }

        .hg-profile-feedback {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          margin-top: 20px;
          padding: 12px 14px;
          border-radius: 11px;
          font-size: 12px;
          line-height: 1.5;
        }

        .hg-profile-feedback.error {
          border: 1px solid rgba(255,105,105,0.25);
          color: #ffb1b1;
          background: rgba(220,65,65,0.10);
        }

        .hg-profile-feedback.success {
          border: 1px solid rgba(69,220,160,0.25);
          color: #8aebc3;
          background: rgba(46,190,133,0.10);
        }

        .hg-profile-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 15px;
          margin-top: 25px;
          padding-top: 22px;
          border-top: 1px solid rgba(255,255,255,0.08);
        }

        .hg-profile-security-note {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #7f9ab8;
          font-size: 10px;
        }

        .hg-profile-security-note svg {
          color: #61d6ad;
          flex-shrink: 0;
        }

        .hg-profile-save {
          min-width: 175px;
          min-height: 47px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 12px 20px;
          border: 1px solid rgba(255,255,255,0.18);
          border-radius: 12px;
          color: white;
          background: linear-gradient(110deg, #218df4, #5269f5);
          box-shadow: 0 8px 24px rgba(42,125,255,0.23);
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          transition: 0.25s ease;
        }

        .hg-profile-save:hover:not(:disabled) {
          transform: translateY(-3px);
          box-shadow: 0 12px 30px rgba(42,125,255,0.42);
          filter: brightness(1.12);
        }

        .hg-profile-save:active:not(:disabled) {
          transform: scale(0.97);
        }

        .hg-profile-save:disabled {
          opacity: 0.65;
          cursor: wait;
        }

        @media (max-width: 760px) {
          .hg-profile-page {
            padding: 24px 15px 45px;
          }

          .hg-profile-card {
            grid-template-columns: 1fr;
          }

          .hg-profile-sidebar {
            padding: 28px 20px;
            border-right: none;
            border-bottom: 1px solid rgba(255,255,255,0.08);
          }

          .hg-profile-avatar-wrap {
            width: 112px;
            height: 112px;
            margin: 5px 0 17px;
          }

          .hg-profile-form-area {
            padding: 27px 22px;
          }
        }

        @media (max-width: 480px) {
          .hg-profile-fields {
            grid-template-columns: 1fr;
            gap: 17px;
          }

          .hg-profile-field.full {
            grid-column: auto;
          }

          .hg-profile-form-area {
            padding: 24px 17px;
          }

          .hg-profile-actions {
            align-items: stretch;
            flex-direction: column;
          }

          .hg-profile-save {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .hg-profile-avatar-ring {
            animation: none;
          }
        }
      `}</style>

      <div className="hg-profile-glow one" />
      <div className="hg-profile-glow two" />

      <motion.div
        className="hg-profile-wrapper"
        initial={{ opacity: 0, y: 35, scale: 0.975 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 0.65,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <motion.button
          type="button"
          className="hg-profile-back"
          onClick={() => navigate("/user")}
          whileHover={{ x: -4 }}
          whileTap={{ scale: 0.96 }}
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </motion.button>

        <div className="hg-profile-heading">
          <span className="hg-profile-eyebrow">
            <Sparkles size={15} />
            PERSONAL ACCOUNT
          </span>

          <h1>Your Profile</h1>

          <p>
            Manage your personal information and keep your HOMEGENIX
            account up to date.
          </p>
        </div>

        <motion.div
          className="hg-profile-card"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.55 }}
        >
          <aside className="hg-profile-sidebar">
            <div className="hg-profile-avatar-wrap">
              <div className="hg-profile-avatar-ring" />

              <div className="hg-profile-avatar">
                {photo ? (
                  <img src={photo} alt="Your profile" />
                ) : (
                  <UserRound size={65} />
                )}
              </div>

              <label
                className="hg-profile-camera"
                title="Change profile photo"
              >
                <Camera size={18} />

                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={updatePhoto}
                  disabled={compressing || saving}
                />
              </label>
            </div>

            <h2>{form.name.trim() || "Your Name"}</h2>

            <p>{form.email || "Add your email address"}</p>

            <div className="hg-profile-account-tag">
              <CheckCircle size={14} />
              HOMEGENIX CUSTOMER
            </div>

            <div className="hg-profile-photo-hint">
              <Camera size={15} />
              <br />
              {compressing
                ? "Optimizing your photo..."
                : "Upload a profile photograph."}
              <br />
              PNG, JPG or WEBP · Maximum 2 MB
              <br />
              <span>Optimized for your 50 KB storage limit.</span>
            </div>
          </aside>

          <section className="hg-profile-form-area">
            <div className="hg-profile-form-title">
              <h3>Personal Information</h3>
              <p>Update your details using the fields below.</p>
            </div>

            <form onSubmit={saveProfile}>
              <div className="hg-profile-fields">
                <div className="hg-profile-field">
                  <label htmlFor="hg-user-name">
                    <User size={15} />
                    Full Name
                  </label>

                  <div className="hg-profile-input-wrap">
                    <input
                      id="hg-user-name"
                      name="name"
                      type="text"
                      value={form.name}
                      onChange={updateField}
                      placeholder="Enter your full name"
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>

                <div className="hg-profile-field">
                  <label htmlFor="hg-user-phone">
                    <Phone size={15} />
                    Phone Number
                  </label>

                  <div className="hg-profile-input-wrap">
                    <input
                      id="hg-user-phone"
                      name="phone"
                      type="tel"
                      value={form.phone}
                      onChange={updateField}
                      placeholder="Enter your phone number"
                      autoComplete="tel"
                      required
                    />
                  </div>
                </div>

                <div className="hg-profile-field full">
                  <label htmlFor="hg-user-email">
                    <Mail size={15} />
                    Email Address
                  </label>

                  <div className="hg-profile-input-wrap">
                    <input
                      id="hg-user-email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={updateField}
                      placeholder="Enter your email address"
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="hg-profile-field">
                  <label htmlFor="hg-user-dob">
                    <CalendarDays size={15} />
                    Date of Birth
                  </label>

                  <div className="hg-profile-input-wrap">
                    <input
                      id="hg-user-dob"
                      name="dob"
                      type="date"
                      value={form.dob}
                      onChange={updateField}
                    />
                  </div>
                </div>

                <div className="hg-profile-field full">
                  <label htmlFor="hg-user-address">
                    <MapPin size={15} />
                    Saved Address
                  </label>

                  <div className="hg-profile-input-wrap">
                    <textarea
                      id="hg-user-address"
                      name="address"
                      rows={3}
                      value={form.address}
                      onChange={updateField}
                      placeholder="Enter your complete home address"
                      autoComplete="street-address"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <motion.div
                  className="hg-profile-feedback error"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {error}
                </motion.div>
              )}

              {message && (
                <motion.div
                  className="hg-profile-feedback success"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <CheckCircle size={17} />
                  {message}
                </motion.div>
              )}

              <div className="hg-profile-actions">
                <div className="hg-profile-security-note">
                  <ShieldCheck size={15} />
                  Your information belongs to your account.
                </div>

                <motion.button
                  type="submit"
                  className="hg-profile-save"
                  disabled={saving || compressing}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                >
                  {saving ? (
                    <>
                      <Save size={17} />
                      Saving...
                    </>
                  ) : compressing ? (
                    <>
                      <Camera size={17} />
                      Processing photo...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      Save Profile
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          </section>
        </motion.div>
      </motion.div>
    </div>
  );
}
