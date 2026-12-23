
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  QrCode,
  ReceiptText,
  CalendarDays,
  Clock3,
  IndianRupee,
  CheckCircle2,
  ShieldCheck,
  Copy,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

export default function QRCodeModal({
  booking,
  workerName = "Service Professional",
  qrImage = "",
  amount,
  onPaymentDone,
  onClose,
  onSuccessVideoDone,
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [showSuccessVideo, setShowSuccessVideo] = useState(false);
  const videoFinishedRef = useRef(false);

  const details = useMemo(() => {
    const data = booking || {};

    const serviceAmount = Number(
      data.service_amount ??
      data.serviceAmount ??
      data.amount ??
      amount ??
      0
    );

    const tip = Number(
      data.tip_amount ??
      data.tipAmount ??
      data.tip ??
      0
    );

    const total = serviceAmount + tip;

    return {
      reference:
        data.booking_reference ||
        data.bookingReference ||
        data.reference ||
        data.booking_id ||
        data.id ||
        "Not available",

      serviceAmount,
      tip,
      total,

      paymentStatus:
        data.payment_status ||
        data.paymentStatus ||
        "UNPAID",

      createdAt:
        data.created_at ||
        data.createdAt ||
        null,

      acceptedAt:
        data.accepted_at ||
        data.acceptedAt ||
        null,
    };
  }, [booking, amount]);

  const formatDate = (value) => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Not available";
    }

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  useEffect(() => {
  const handleEscape = (event) => {
    if (
      event.key === "Escape" &&
      !confirming &&
      !showSuccessVideo
    ) {
      onClose?.();
    }
  };

  window.addEventListener("keydown", handleEscape);

  return () => {
    window.removeEventListener("keydown", handleEscape);
  };
}, [confirming, showSuccessVideo, onClose]);

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(
        String(details.reference)
      );
    } catch {
      setError("Unable to copy booking reference.");
    }
  };

  const finishSuccessVideo = () => {
  if (videoFinishedRef.current) return;

  videoFinishedRef.current = true;
  setShowSuccessVideo(false);
  onSuccessVideoDone?.();
};
  const handlePaymentReceived = async () => {
    if (confirming || !onPaymentDone) return;

    setConfirming(true);
    setError("");

    try {
      const result = await onPaymentDone();

      if (result?.success === false) {
        setError(
          result.message ||
          "Unable to complete payment confirmation."
        );
        return;
      }

      // Start the success video after payment confirmation succeeds.
videoFinishedRef.current = false;
setShowSuccessVideo(true);
    } catch (paymentError) {
      console.error("Payment confirmation error:", paymentError);

      setError(
        paymentError?.message ||
        "Payment confirmation failed. Please try again."
      );
    } finally {
      setConfirming(false);
    }
  };

  const money = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN")}`;

  return (
    <AnimatePresence>
      <motion.div
        className="hg-payment-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !confirming) {
            onClose?.();
          }
        }}
      >
        <motion.div
          className="hg-payment-modal"
          initial={{ opacity: 0, y: 35, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 25, scale: 0.96 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="hg-payment-title"
        >
          <button
            type="button"
            className="hg-payment-close"
            onClick={onClose}
            disabled={confirming}
            aria-label="Close payment window"
          >
            <X size={20} />
          </button>

          <div className="hg-payment-header">
            <motion.div
              className="hg-payment-header-icon"
              initial={{ rotate: -20, scale: 0.7 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ delay: 0.15, duration: 0.35 }}
            >
              <ReceiptText size={27} />
            </motion.div>
            <AnimatePresence>
  {showSuccessVideo && (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100dvh",
        background: "#031b12",
        zIndex: 11000,
        overflow: "hidden",
      }}
    >
      <video
        src="/videos/payment.mp4"
        autoPlay
        muted
        playsInline
        onEnded={finishSuccessVideo}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
        }}
      />

      <button
        type="button"
        onClick={finishSuccessVideo}
        style={{
          position: "absolute",
          left: "50%",
          bottom: "28px",
          transform: "translateX(-50%)",
          padding: "12px 34px",
          border: "1px solid rgba(255,255,255,0.65)",
          borderRadius: "30px",
          background: "rgba(0,30,18,0.72)",
          color: "#ffffff",
          fontSize: "15px",
          fontWeight: 700,
          letterSpacing: "0.5px",
          cursor: "pointer",
          backdropFilter: "blur(12px)",
          boxShadow: "0 5px 25px rgba(0,0,0,0.25)",
          zIndex: 11001,
        }}
      >
        Skip
      </button>
    </motion.div>
  )}
</AnimatePresence>

            <span className="hg-payment-eyebrow">
              HOMEGENIX PAYMENT SUMMARY
            </span>

            <h2 id="hg-payment-title">
              Service Completion Bill
            </h2>

            <p>
              Review the bill and confirm payment received.
            </p>
          </div>

          <div className="hg-payment-body">
            <motion.section
              className="hg-payment-total-card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
            >
              <span>Total Amount</span>

              <strong>
                {money(details.total)}
              </strong>

              <small>
                Service amount {details.tip > 0 ? "including tip" : ""}
              </small>
            </motion.section>

            <section className="hg-payment-details">
              <h3>
                <ReceiptText size={17} />
                Bill Details
              </h3>

              {[
                {
                  label: "Booking Reference",
                  value: details.reference,
                  copy: true,
                },
                {
                  label: "Service Amount",
                  value: money(details.serviceAmount),
                },
                ...(details.tip > 0
                  ? [{
                      label: "Customer Tip",
                      value: money(details.tip),
                    }]
                  : []),
                {
                  label: "Payment Status",
                  value: details.paymentStatus,
                  status: true,
                },
                {
                  label: "Booking Created",
                  value: formatDate(details.createdAt),
                },
                {
                  label: "Worker Accepted",
                  value: formatDate(details.acceptedAt),
                },
              ].map((item, index) => (
                <motion.div
                  className="hg-payment-detail-row"
                  key={item.label}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: 0.2 + index * 0.08,
                  }}
                >
                  <span>{item.label}</span>

                  <strong>
                    {item.status ? (
                      <span className="hg-payment-status">
                        {item.value}
                      </span>
                    ) : (
                      item.value
                    )}

                    {item.copy && (
                      <button
                        type="button"
                        className="hg-payment-copy"
                        onClick={copyReference}
                        title="Copy booking reference"
                      >
                        <Copy size={13} />
                      </button>
                    )}
                  </strong>
                </motion.div>
              ))}
            </section>

            <motion.section
              className="hg-payment-qr-section"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65 }}
            >
              <div className="hg-payment-qr-heading">
                <div className="hg-payment-qr-icon">
                  <QrCode size={21} />
                </div>

                <div>
                  <h3>Worker Payment QR</h3>
                  <p>
                    Scan this QR code to pay the service professional.
                  </p>
                </div>
              </div>

              {qrImage ? (
                <motion.div
                  className="hg-payment-qr-frame"
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.8 }}
                >
                  <img
                    src={qrImage}
                    alt="Worker payment QR code"
                  />
                </motion.div>
              ) : (
                <div className="hg-payment-no-qr">
                  <AlertCircle size={27} />
                  <strong>Worker QR code unavailable</strong>
                  <span>
                    The worker needs to upload a payment QR
                    in their Worker Profile.
                  </span>
                </div>
              )}

              <div className="hg-payment-worker-name">
                <ShieldCheck size={16} />
                Payment to: {workerName}
              </div>
            </motion.section>

            <div className="hg-payment-note">
              <ShieldCheck size={17} />
              <span>
                Confirm only after checking that the payment
                has actually reached your account. UPI transfers
                are not automatically verified by HOMEGENIX.
              </span>
            </div>

            {error && (
              <motion.div
                className="hg-payment-error"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <AlertCircle size={17} />
                {error}
              </motion.div>
            )}

            <motion.button
              type="button"
              className="hg-payment-confirm"
              onClick={handlePaymentReceived}
              disabled={confirming || !onPaymentDone}
              whileHover={!confirming ? { y: -2 } : {}}
              whileTap={!confirming ? { scale: 0.98 } : {}}
            >
              {confirming ? (
                <>
                  <LoaderCircle
                    size={19}
                    className="hg-payment-spinner"
                  />
                  Confirming Payment...
                </>
              ) : (
                <>
                  <CheckCircle2 size={20} />
                  Payment Received
                </>
              )}
            </motion.button>

            <button
              type="button"
              className="hg-payment-cancel"
              onClick={onClose}
              disabled={confirming}
            >
              Close
            </button>
          </div>
        </motion.div>

        <style>{`
          .hg-payment-overlay {
            position: fixed;
            inset: 0;
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 18px;
            background: rgba(8, 20, 42, .68);
            backdrop-filter: blur(9px);
            overflow-y: auto;
          }

          .hg-payment-modal {
            position: relative;
            width: 100%;
            max-width: 510px;
            max-height: 94vh;
            overflow-y: auto;
            background: #fff;
            border-radius: 23px;
            box-shadow: 0 25px 80px rgba(0,0,0,.28);
            color: #183452;
          }

          .hg-payment-close {
            position: absolute;
            top: 15px;
            right: 15px;
            z-index: 2;
            width: 37px;
            height: 37px;
            display: grid;
            place-items: center;
            border: 1px solid rgba(255,255,255,.25);
            border-radius: 50%;
            background: rgba(255,255,255,.15);
            color: white;
            cursor: pointer;
          }

          .hg-payment-close:disabled {
            opacity: .5;
            cursor: wait;
          }

          .hg-payment-header {
            padding: 29px 24px 25px;
            text-align: center;
            color: white;
            background:
              radial-gradient(circle at 85% 10%,rgba(100,190,255,.3),transparent 35%),
              linear-gradient(125deg,#102e54,#1762a5 65%,#426ce5);
          }

          .hg-payment-header-icon {
            width: 55px;
            height: 55px;
            display: grid;
            place-items: center;
            margin: 0 auto 13px;
            border-radius: 17px;
            background: rgba(255,255,255,.16);
            border: 1px solid rgba(255,255,255,.22);
          }

          .hg-payment-eyebrow {
            color: #a9d9ff;
            font-size: 10px;
            font-weight: 900;
            letter-spacing: 1.6px;
          }

          .hg-payment-header h2 {
            margin: 9px 0 6px;
            font-size: 23px;
            font-weight: 850;
          }

          .hg-payment-header p {
            margin: 0;
            color: #d9ebff;
            font-size: 12px;
          }

          .hg-payment-body {
            padding: 21px 23px 24px;
          }

          .hg-payment-total-card {
            padding: 18px;
            text-align: center;
            border: 1px solid #d9e9fb;
            border-radius: 16px;
            background: linear-gradient(135deg,#f0f7ff,#f8fbff);
          }

          .hg-payment-total-card span,
          .hg-payment-total-card small {
            display: block;
            color: #6d829d;
            font-size: 12px;
          }

          .hg-payment-total-card strong {
            display: block;
            margin: 5px 0;
            color: #1766bd;
            font-size: 31px;
            font-weight: 900;
          }

          .hg-payment-details {
            margin-top: 22px;
          }

          .hg-payment-details h3,
          .hg-payment-qr-heading h3 {
            display: flex;
            align-items: center;
            gap: 8px;
            margin: 0;
            color: #1c3b60;
            font-size: 14px;
            font-weight: 850;
          }

          .hg-payment-details h3 {
            margin-bottom: 12px;
          }

          .hg-payment-detail-row {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 12px;
            padding: 11px 0;
            border-bottom: 1px dashed #e5ebf3;
            font-size: 12px;
          }

          .hg-payment-detail-row > span {
            color: #7a8ca4;
          }

          .hg-payment-detail-row > strong {
            display: flex;
            align-items: center;
            gap: 7px;
            color: #294769;
            text-align: right;
            overflow-wrap: anywhere;
            max-width: 65%;
          }

          .hg-payment-copy {
            display: grid;
            place-items: center;
            padding: 4px;
            border: 0;
            border-radius: 5px;
            color: #347ed0;
            background: #edf5ff;
            cursor: pointer;
          }

          .hg-payment-status {
            padding: 4px 9px;
            color: #a45c0a;
            background: #fff4df;
            border-radius: 20px;
            font-size: 10px;
          }

          .hg-payment-qr-section {
            margin-top: 22px;
            padding: 17px;
            border: 1px solid #e0eaf6;
            border-radius: 16px;
            background: #fbfdff;
          }

          .hg-payment-qr-heading {
            display: flex;
            align-items: center;
            gap: 11px;
          }

          .hg-payment-qr-icon {
            width: 40px;
            height: 40px;
            display: grid;
            place-items: center;
            flex-shrink: 0;
            color: #347ed0;
            background: #eaf3ff;
            border-radius: 12px;
          }

          .hg-payment-qr-heading p {
            margin: 5px 0 0;
            color: #8091a7;
            font-size: 11px;
            line-height: 1.5;
          }

          .hg-payment-qr-frame {
            width: 190px;
            height: 190px;
            display: grid;
            place-items: center;
            margin: 17px auto 12px;
            padding: 9px;
            border: 1px solid #dfe8f4;
            border-radius: 15px;
            background: white;
            box-shadow: 0 5px 20px rgba(30,70,120,.07);
          }

          .hg-payment-qr-frame img {
            width: 100%;
            height: 100%;
            object-fit: contain;
          }

          .hg-payment-no-qr {
            min-height: 135px;
            margin-top: 15px;
            padding: 17px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 8px;
            color: #b46c26;
            text-align: center;
            border: 1px dashed #e8c99f;
            border-radius: 13px;
            background: #fffaf3;
          }

          .hg-payment-no-qr strong {
            font-size: 13px;
          }

          .hg-payment-no-qr span {
            color: #947b5e;
            font-size: 11px;
            line-height: 1.5;
          }

          .hg-payment-worker-name {
            display: flex;
            justify-content: center;
            align-items: center;
            gap: 6px;
            color: #52718f;
            font-size: 11px;
            font-weight: 750;
          }

          .hg-payment-note {
            display: flex;
            align-items: flex-start;
            gap: 9px;
            margin-top: 16px;
            padding: 12px;
            color: #58728e;
            background: #eef6ff;
            border-radius: 11px;
            font-size: 11px;
            line-height: 1.6;
          }

          .hg-payment-note svg {
            flex-shrink: 0;
            color: #347ed0;
          }

          .hg-payment-error {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-top: 13px;
            padding: 11px;
            border-radius: 9px;
            color: #b52e43;
            background: #fff0f2;
            font-size: 12px;
          }

          .hg-payment-confirm {
            width: 100%;
            min-height: 49px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 9px;
            margin-top: 18px;
            border: none;
            border-radius: 12px;
            color: white;
            background: linear-gradient(110deg,#1678d2,#5269ed);
            box-shadow: 0 7px 18px rgba(48,110,205,.2);
            font-size: 13px;
            font-weight: 850;
            cursor: pointer;
            transition: .2s ease;
          }

          .hg-payment-confirm:disabled {
            opacity: .6;
            cursor: not-allowed;
            box-shadow: none;
          }

          .hg-payment-spinner {
            animation: hg-payment-spin 1s linear infinite;
          }

          @keyframes hg-payment-spin {
            to { transform: rotate(360deg); }
          }

          .hg-payment-cancel {
            width: 100%;
            margin-top: 10px;
            padding: 10px;
            border: 0;
            color: #74869d;
            background: transparent;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
          }

          .hg-payment-cancel:disabled {
            opacity: .5;
            cursor: wait;
          }

          @media(max-width:520px) {
            .hg-payment-overlay {
              padding: 9px;
            }

            .hg-payment-modal {
              max-height: 96vh;
              border-radius: 18px;
            }

            .hg-payment-header {
              padding: 25px 17px 21px;
            }

            .hg-payment-body {
              padding: 17px;
            }

            .hg-payment-header h2 {
              font-size: 20px;
            }
          }

          @media(prefers-reduced-motion:reduce) {
            .hg-payment-modal *,
            .hg-payment-modal *::before {
              animation: none !important;
              transition: none !important;
            }
          }
        `}</style>
      </motion.div>
    </AnimatePresence>
  );
}
