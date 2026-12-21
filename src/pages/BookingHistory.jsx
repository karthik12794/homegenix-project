
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Clock,
  CheckCircle,
} from "lucide-react";

import { useApp } from "../context/AppContext";
import BookingCard from "../components/BookingCard";

const CANCELLABLE_STATUSES = [
  "REQUESTED",
  "ACCEPTED",
];

export default function BookingHistory() {
  const navigate = useNavigate();

  const {
    user,
    bookings,
    updateBooking,
    addNotification,
  } = useApp();

  // SHOW ONLY THIS CUSTOMER'S BOOKINGS
  const userBookings = useMemo(() => {
    return bookings
      .filter(
        (booking) =>
          booking.userId === user?.id ||
          (!booking.userId &&
            booking.customer === user?.name)
      )
      .sort((a, b) => {
        const dateA = new Date(
          a.createdAt || a.date || 0
        ).getTime();

        const dateB = new Date(
          b.createdAt || b.date || 0
        ).getTime();

        return dateB - dateA;
      });
  }, [bookings, user]);

  // CANCEL BOOKING
  const cancelBooking = (booking) => {
    if (!CANCELLABLE_STATUSES.includes(booking.status)) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    updateBooking(booking.id, {
      status: "CANCELLED",
      cancelledAt: new Date().toISOString(),
      cancelledBy: "CUSTOMER",
    });

    addNotification(
      "Booking cancelled",
      `Your ${booking.service} booking has been cancelled.`
    );
  };

  // FORMAT DATE
  const formatDate = (dateValue) => {
    if (!dateValue) return "Date not specified";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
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
          YOUR SERVICE ACTIVITY
        </span>

        <h1>Booking History</h1>

        <p>
          View and manage all your HOMEGENIX bookings.
        </p>
      </div>

      {/* EMPTY STATE */}
      {userBookings.length === 0 ? (
        <div className="empty-state">
          <CalendarDays size={35} />

          <h3>No bookings yet</h3>

          <p>
            Your service bookings will appear here.
          </p>

          <button
            type="button"
            className="primary-button"
            onClick={() => navigate("/user")}
          >
            Explore Services
          </button>
        </div>
      ) : (
        <div className="bookings-list">
          {userBookings.map((booking) => (
            <div
              className="history-booking"
              key={booking.id}
            >
              <BookingCard booking={booking} />

              {/* BOOKING DETAILS */}
              <div className="history-details">
                <span>
                  <MapPin size={15} />

                  {booking.location ||
                    "Location not specified"}
                </span>

                <span>
                  <CalendarDays size={15} />

                  {formatDate(booking.date)}
                </span>

                {booking.time && (
                  <span>
                    <Clock size={15} />

                    {booking.time}
                  </span>
                )}
              </div>

              {/* CANCEL BOOKING */}
              {CANCELLABLE_STATUSES.includes(
                booking.status
              ) && (
                <button
                  type="button"
                  className="danger-button"
                  onClick={() => cancelBooking(booking)}
                >
                  Cancel Booking
                </button>
              )}

              {/* COMPLETED */}
              {["COMPLETED", "CLOSED"].includes(
                booking.status
              ) && (
                <span className="success-message">
                  <CheckCircle size={17} />

                  Service completed. Thank you for using HOMEGENIX!
                </span>
              )}

              {/* CANCELLED */}
              {booking.status === "CANCELLED" && (
                <span className="success-message">
                  This booking has been cancelled.
                </span>
              )}

              {/* JOB ALREADY STARTED */}
              {[
                "ARRIVED",
                "AUTHORIZATION_REQUESTED",
                "VERIFIED",
                "IN_PROGRESS",
              ].includes(booking.status) && (
                <span className="success-message">
                  Your service is in progress. Contact support
                  if you need assistance.
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
