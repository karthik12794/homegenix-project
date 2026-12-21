
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  QrCode,
  CheckCircle,
  ShieldCheck,
  Copy,
  Check,
  IndianRupee,
  AlertCircle,
  Smartphone,
  Sparkles,
} from "lucide-react";

export default function QRCodeModal({
  workerName,
  qrImage,
  amount,
  onPaymentDone,
  onClose,
}) {
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const numericAmount = Number(amount);
  const paymentAmount =
    Number.isFinite(numericAmount) && numericAmount >= 0
      ? numericAmount
      : 0;

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !confirming) {
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [onClose, confirming]);

  const copyAmount = async () => {
    try {
      await navigator.clipboard.writeText(String(paymentAmount));
      setCopied(true);

      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handlePaymentDone = async () => {
    if (
      !qrImage ||
      confirming ||
      typeof onPaymentDone !== "function"
    ) {
      return;
    }

    setConfirming(true);

    try {
      await onPaymentDone();
    } catch (error) {
      console.error("Payment confirmation failed:", error);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="hg-payment-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (
            event.target === event.currentTarget &&
            !confirming
          ) {
            onClose?.();
          }
        }}
      >
        <motion.div
          className="hg-payment-modal"
          initial={{ opacity: 0, scale: 0.9, y: 35 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 25 }}
          transition={{ type: "spring", stiffness: 180, damping: 22 }}
        >
          <button
            type="button"
            className="hg-payment-close"
            onClick={onClose}
            disabled={confirming}
            aria-label="Close payment"
          >
            <X size={20} />
          </button>

          <div className="hg-payment-heading">
            <motion.div
              className="hg-payment-icon"
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
            >
              <QrCode size={31} />
              <Sparkles className="hg-payment-sparkle" size={14} />
            </motion.div>

            <span>PAYMENT EXPERIENCE</span>
            <h2>Complete Your Payment</h2>
            <p>Pay your service professional directly.</p>
          </div>

          <div className="hg-payment-worker">
            <div className="hg-payment-worker-icon">
              <Smartphone size={21} />
            </div>

            <div>
              <small>PAYING TO</small>
              <strong>{workerName || "Service Professional"}</strong>
            </div>
          </div>

          <div className="hg-payment-amount">
            <span>AMOUNT TO PAY</span>

            <div>
              <IndianRupee size={27} />
              <strong>{paymentAmount.toLocaleString("en-IN")}</strong>
            </div>

            <button
              type="button"
              className="hg-copy-amount"
              onClick={copyAmount}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy amount"}
            </button>
          </div>

          <div className="hg-payment-qr">
            {qrImage ? (
              <>
                <img
                  src={qrImage}
                  alt="Worker payment QR code"
                />
                <span>SCAN USING YOUR PAYMENT APP</span>
              </>
            ) : (
              <div className="hg-payment-no-qr">
                <QrCode size={48} />
                <strong>QR code unavailable</strong>
                <p>The worker has not uploaded a payment QR yet.</p>
              </div>
            )}
          </div>

          <div className="hg-payment-instructions">
            <ShieldCheck size={18} />

            <p>
              Open your payment app, scan the QR code, and verify
              the recipient and amount before paying.
            </p>
          </div>

          <div className="hg-payment-warning">
            <AlertCircle size={16} />
            <span>
              Only confirm after completing the payment.
              HOMEGENIX does not automatically verify external UPI transfers.
            </span>
          </div>

          <button
            type="button"
            className="hg-payment-confirm"
            disabled={
              !qrImage ||
              confirming ||
              typeof onPaymentDone !== "function"
            }
            onClick={handlePaymentDone}
          >
            <CheckCircle size={19} />
            {confirming ? "CONFIRMING..." : "PAYMENT DONE"}
          </button>

          <p className="hg-payment-footer">
            HOMEGENIX · PAYMENT CONFIRMATION
          </p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
