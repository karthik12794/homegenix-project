import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import AdminQueries from "../components/AdminQueries";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: "⌂" },
  { id: "users", label: "Users Monitoring", icon: "♙" },
  { id: "workers", label: "Workers Monitoring", icon: "⚒" },
  { id: "bookings", label: "Bookings Monitoring", icon: "▤" },
  { id: "payments", label: "Payment Monitoring", icon: "₹" },
  { id: "reviews", label: "Reviews Monitoring", icon: "★" },
  { id: "queries", label: "Queries", icon: "✉" },
  { id: "reports", label: "Reports & Export", icon: "⇩" },
];

const formatDate = (value, includeTime = false) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime
      ? { hour: "2-digit", minute: "2-digit" }
      : {}),
  });
};

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;
const reportButtonStyle = {
  border: "1px solid #dce7f8",
  background: "linear-gradient(135deg, #f4f8ff, #eaf1ff)",
  color: "#2459b8",
  padding: "13px 17px",
  borderRadius: 11,
  fontSize: 12,
  fontWeight: 800,
  cursor: "pointer",
  transition: "all 0.2s ease",
};

function StatusBadge({ value }) {
  const status = String(value || "UNKNOWN").toUpperCase();

  let className = "status-neutral";

  if (
    ["COMPLETED", "PAID", "AVAILABLE", "ACCEPTED", "VERIFIED"].includes(status)
  ) {
    className = "status-success";
  } else if (
    ["REQUESTED", "PENDING", "UNPAID", "IN_PROGRESS"].includes(status)
  ) {
    className = "status-warning";
  } else if (
    ["CANCELLED", "REJECTED", "CLOSED", "UNAVAILABLE"].includes(status)
  ) {
    className = "status-danger";
  }

  return <span className={`status-badge ${className}`}>{status.replaceAll("_", " ")}</span>;
}

function SummaryCard({ icon, label, value, description }) {
  return (
    <div className="admin-summary-card">
      <div className="summary-card-top">
        <span className="summary-icon">{icon}</span>
        <span className="summary-indicator">Live data</span>
      </div>
      <p className="summary-label">{label}</p>
      <h2>{value ?? 0}</h2>
      <p className="summary-description">{description}</p>
    </div>
  );
}

function SectionHeader({ eyebrow, title, description, count }) {
  return (
    <div className="section-heading">
      <div>
        <span className="section-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {count !== undefined && (
        <span className="record-count">{count} records</span>
      )}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="admin-search">
      <span>⌕</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search">
          ×
        </button>
      )}
    </div>
  );
}

function LoadingMessage({ text = "Loading data..." }) {
  return (
    <div className="admin-message">
      <span className="loading-spinner" />
      {text}
    </div>
  );
}

function ErrorMessage({ message }) {
  return <div className="admin-error">Unable to load data: {message}</div>;
}

function EmptyMessage({ text }) {
  return <div className="admin-empty">{text}</div>;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [activeSection, setActiveSection] = useState("overview");
  const [reportMonth, setReportMonth] = useState(() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
});


  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState("");
  const [userSearch, setUserSearch] = useState("");

  const [workers, setWorkers] = useState([]);
  const [workersLoading, setWorkersLoading] = useState(true);
  const [workersError, setWorkersError] = useState("");
  const [workerSearch, setWorkerSearch] = useState("");

  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState("");
  const [bookingSearch, setBookingSearch] = useState("");

  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [reviewSearch, setReviewSearch] = useState("");

  const handleAdminLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      navigate("/", { replace: true });
    } catch (err) {
      console.error("Admin logout error:", err);
      setLogoutError(err.message || "Unable to log out. Please try again.");
      setLoggingOut(false);
    }
  };

  // Load overview
  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const { data, error } = await supabase.rpc(
          "homegenix_admin_dashboard_overview"
        );
        if (error) throw error;
        setDashboardData(data);
      } catch (err) {
        console.error("Admin dashboard error:", err);
        setError(err.message || "Unable to load dashboard.");
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  // Load users
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const { data, error } = await supabase.rpc(
          "homegenix_admin_get_users"
        );
        if (error) throw error;
        setUsers(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Admin users error:", err);
        setUsersError(err.message || "Unable to load users.");
      } finally {
        setUsersLoading(false);
      }
    };
    loadUsers();
  }, []);

  // Load workers
  useEffect(() => {
    const loadWorkers = async () => {
      try {
        const { data, error } = await supabase.rpc(
          "homegenix_admin_get_workers"
        );
        if (error) throw error;
        setWorkers(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Admin workers error:", err);
        setWorkersError(err.message || "Unable to load workers.");
      } finally {
        setWorkersLoading(false);
      }
    };
    loadWorkers();
  }, []);

  // Load bookings
  useEffect(() => {
    const loadBookings = async () => {
      try {
        const { data, error } = await supabase.rpc(
          "homegenix_admin_get_bookings"
        );
        if (error) throw error;
        setBookings(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Admin bookings error:", err);
        setBookingsError(err.message || "Unable to load bookings.");
      } finally {
        setBookingsLoading(false);
      }
    };
    loadBookings();
  }, []);

  // Load reviews
  useEffect(() => {
    const loadReviews = async () => {
      try {
        const { data, error } = await supabase.rpc(
          "homegenix_admin_get_reviews"
        );
        if (error) throw error;
        setReviews(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Admin reviews error:", err);
        setReviewsError(err.message || "Unable to load reviews.");
      } finally {
        setReviewsLoading(false);
      }
    };
    loadReviews();
  }, []);

  // Realtime: Automatically refresh reviews and rating overview
  useEffect(() => {
    const channel = supabase
      .channel("admin-booking-reviews-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "booking_reviews",
        },
        async () => {
          try {
            const [reviewsResult, overviewResult] = await Promise.all([
              supabase.rpc("homegenix_admin_get_reviews"),
              supabase.rpc("homegenix_admin_dashboard_overview"),
            ]);

            if (reviewsResult.error) throw reviewsResult.error;
            if (overviewResult.error) throw overviewResult.error;

            setReviews(
              Array.isArray(reviewsResult.data)
                ? reviewsResult.data
                : []
            );

            setDashboardData(overviewResult.data);
            setReviewsError("");
          } catch (err) {
            console.error("Realtime review update error:", err);
            setReviewsError(
              err.message || "Unable to refresh reviews."
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);


  // Search filters
  const filteredUsers = useMemo(() => {
    const search = userSearch.toLowerCase().trim();
    return users.filter((user) =>
      [user.name, user.email].some((value) =>
        String(value || "").toLowerCase().includes(search)
      )
    );
  }, [users, userSearch]);

  const filteredWorkers = useMemo(() => {
    const search = workerSearch.toLowerCase().trim();
    return workers.filter((worker) =>
      [
        worker.name,
        worker.email,
        worker.profession,
        worker.location,
      ].some((value) =>
        String(value || "").toLowerCase().includes(search)
      )
    );
  }, [workers, workerSearch]);

  const filteredBookings = useMemo(() => {
    const search = bookingSearch.toLowerCase().trim();
    return bookings.filter((booking) =>
      [
        booking.booking_code,
        booking.customer_name,
        booking.customer_email,
        booking.worker_name,
        booking.worker_email,
        booking.service,
        booking.status,
        booking.payment_status,
        booking.location,
      ].some((value) =>
        String(value || "").toLowerCase().includes(search)
      )
    );
  }, [bookings, bookingSearch]);

  const filteredReviews = useMemo(() => {
    const search = reviewSearch.toLowerCase().trim();
    return reviews.filter((review) =>
      [
        review.booking_code,
        review.customer_name,
        review.customer_email,
        review.worker_name,
        review.worker_email,
        review.service,
        review.review,
        review.rating,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(search)
      )
    );
  }, [reviews, reviewSearch]);

  const bookingStatuses = dashboardData?.booking_statuses || {};
  const statusEntries = Object.entries(bookingStatuses);
  const statusTotal = statusEntries.reduce(
    (sum, [, count]) => sum + Number(count || 0),
    0
  );

  const recentBookings = dashboardData?.recent_bookings || [];
  // Payment Monitoring calculations
const paymentSummary = useMemo(() => {
  const paidBookings = bookings.filter(
    (booking) => String(booking.payment_status || "").toUpperCase() === "PAID"
  );

  const unpaidBookings = bookings.filter(
    (booking) => String(booking.payment_status || "").toUpperCase() === "UNPAID"
  );

  const completedUnpaid = bookings.filter(
    (booking) =>
      String(booking.status || "").toUpperCase() === "COMPLETED" &&
      String(booking.payment_status || "").toUpperCase() !== "PAID"
  );

  const getTotal = (items) =>
    items.reduce(
      (sum, booking) =>
        sum + Number(booking.amount || 0) + Number(booking.tip || 0),
      0
    );

  return {
    paidCount: paidBookings.length,
    unpaidCount: unpaidBookings.length,
    paidTotal: getTotal(paidBookings),
    unpaidTotal: getTotal(unpaidBookings),
    paidServiceAmount: paidBookings.reduce(
      (sum, booking) => sum + Number(booking.amount || 0),
      0
    ),
    paidTips: paidBookings.reduce(
      (sum, booking) => sum + Number(booking.tip || 0),
      0
    ),
    completedUnpaid: completedUnpaid.length,
  };
}, [bookings]);

const paymentBookings = useMemo(
  () =>
    bookings.filter((booking) =>
      ["PAID", "UNPAID"].includes(
        String(booking.payment_status || "").toUpperCase()
      )
    ),
  [bookings]
);
// Premium PDF Export
const exportPDF = (reportTitle, filename, rows, metadata = {}) => {
  const exportRows = Array.isArray(rows) ? rows : [];

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const formatHeader = (key) =>
    String(key)
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const formatValue = (key, value) => {
    if (value === null || value === undefined || value === "") {
      return "—";
    }

    if (typeof value === "object") {
      return JSON.stringify(value);
    }

    if (
      typeof value === "string" &&
      (key.endsWith("_at") || key === "preferred_date")
    ) {
      const date = new Date(value);

      if (!Number.isNaN(date.getTime())) {
        return date.toLocaleString("en-IN");
      }
    }

    return String(value);
  };

  const columns = exportRows.length > 0 ? Object.keys(exportRows[0]) : [];

  const tableBody = exportRows.map((row) =>
    columns.map((column) => formatValue(column, row[column]))
  );

  if (exportRows.length > 0 && columns.length > 0) {
    autoTable(doc, {
    head: [columns.map(formatHeader)],
    body: tableBody,
    startY: 43,
    margin: {
      top: 43,
      right: 10,
      bottom: 17,
      left: 10,
    },
    theme: "grid",

    styles: {
      font: "helvetica",
      fontSize: 7,
      cellPadding: 2.5,
      textColor: [42, 55, 78],
      lineColor: [225, 233, 244],
      lineWidth: 0.15,
      overflow: "linebreak",
      valign: "middle",
    },

    headStyles: {
      fillColor: [24, 48, 85],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 7,
      cellPadding: 3,
    },

    alternateRowStyles: {
      fillColor: [244, 248, 253],
    },

    tableLineColor: [225, 233, 244],
    tableLineWidth: 0.15,

    willDrawPage: () => {
      // Subtle HOMEGENIX watermark
      doc.setTextColor(241, 245, 250);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(43);

      doc.text("HOMEGENIX", pageWidth / 2, pageHeight / 2, {
        align: "center",
        angle: 25,
      });

      // Header background
      doc.setFillColor(20, 39, 72);
      doc.rect(0, 0, pageWidth, 34, "F");

      // Brand heading
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(19);
      doc.text("HOMEGENIX", 12, 14);

      // Report title
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(reportTitle, 12, 22);

      // Report details
      doc.setFontSize(7.5);
      doc.setTextColor(210, 224, 245);

      const subtitle = metadata.subtitle || "Administrative Report";
      const period = metadata.period || "All available records";

      doc.text(subtitle, 12, 28);
      doc.text(`Period: ${period}`, pageWidth - 12, 22, {
        align: "right",
      });

      doc.text(
        `Generated: ${new Date().toLocaleString("en-IN")}`,
        pageWidth - 12,
        28,
        { align: "right" }
      );
    },

    didDrawPage: () => {
      // Footer
      doc.setDrawColor(220, 229, 241);
      doc.line(10, pageHeight - 12, pageWidth - 10, pageHeight - 12);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(115, 130, 151);

      doc.text("HOMEGENIX | Confidential Administrative Report", 10, pageHeight - 7);
    },
    });
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(105, 120, 142);
    doc.text("No records are available for the selected report period.", 14, 55);
  }

  // Add page numbers after all pages have been generated
  const totalPages = doc.internal.getNumberOfPages();

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(75, 91, 115);

    doc.text(
      `Page ${page} of ${totalPages}`,
      pageWidth - 10,
      pageHeight - 7,
      { align: "right" }
    );
  }

  doc.save(filename);
};

  if (loading) {
    return (
      <div className="admin-full-loading">
        <div className="loading-spinner" />
        <p>Preparing HOMEGENIX Admin Dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-full-error">
        <h2>Dashboard could not be loaded</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  }

  return (
    <div className="homegenix-admin">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');

        .homegenix-admin {
          --admin-blue: #2463eb;
          --admin-dark: #14233e;
          --admin-muted: #718096;
          --admin-border: #e7edf5;
          min-height: 100vh;
          display: flex;
          background: #f4f7fc;
          color: #18263d;
          font-family: 'DM Sans', sans-serif;
        }

        .admin-sidebar {
          width: 258px;
          flex-shrink: 0;
          background: #fff;
          border-right: 1px solid var(--admin-border);
          padding: 27px 17px;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
        }

        .admin-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 3px 10px 31px;
        }

        .admin-brand-icon {
          width: 43px;
          height: 43px;
          border-radius: 14px;
          background: linear-gradient(135deg, #2676ff, #1648bd);
          color: white;
          display: grid;
          place-items: center;
          font-size: 23px;
          font-weight: 800;
          box-shadow: 0 7px 18px #2463eb38;
        }

        .admin-brand-name {
          font-family: Manrope, sans-serif;
          font-size: 19px;
          font-weight: 800;
          letter-spacing: -0.7px;
          color: #172b4d;
        }

        .admin-brand-sub {
          color: #8a98ad;
          font-size: 10px;
          letter-spacing: 1.5px;
          font-weight: 700;
          margin-top: 2px;
        }

        .admin-nav-label {
          color: #a0aabd;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
          padding: 8px 12px 12px;
        }

        .admin-nav {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .admin-nav button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 13px 14px;
          border: 0;
          border-radius: 11px;
          background: transparent;
          color: #687991;
          font: inherit;
          font-size: 13px;
          font-weight: 600;
          text-align: left;
          cursor: pointer;
          transition: .2s ease;
        }

        .admin-nav button:hover {
          background: #f2f6ff;
          color: var(--admin-blue);
          transform: translateX(2px);
        }

        .admin-nav button.active {
          background: #eaf1ff;
          color: #205bd3;
          box-shadow: inset 3px 0 #2868ed;
        }

        .admin-nav-icon {
          width: 22px;
          text-align: center;
          font-size: 19px;
        }

        .admin-sidebar-bottom {
          margin-top: auto;
          padding: 18px 9px 0;
        }

        .admin-secure-card {
          padding: 15px;
          background: linear-gradient(145deg, #eff5ff, #f7faff);
          border: 1px solid #e0eaff;
          border-radius: 13px;
        }

        .admin-secure-card strong {
          display: block;
          font-size: 12px;
          color: #2859a8;
          margin-bottom: 5px;
        }

        .admin-secure-card p {
          font-size: 11px;
          color: #7c8ca5;
          line-height: 1.6;
          margin: 0;
        }

        .admin-logout-button {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          margin-top: 13px;
          padding: 12px 14px;
          border: 1px solid #f1d7dc;
          border-radius: 11px;
          background: #fff7f8;
          color: #c34455;
          font: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: background .2s ease, border-color .2s ease, transform .2s ease;
        }

        .admin-logout-button:hover:not(:disabled) {
          background: #ffedf0;
          border-color: #eab8c1;
          transform: translateY(-1px);
        }

        .admin-logout-button:disabled {
          opacity: .65;
          cursor: wait;
        }

        .admin-logout-error {
          margin: 9px 2px 0;
          color: #b83d48;
          font-size: 10px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .admin-main {
          flex: 1;
          min-width: 0;
          padding: 0 34px 45px;
        }

        .admin-topbar {
          min-height: 83px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          border-bottom: 1px solid #e7edf5;
          margin-bottom: 30px;
        }

        .admin-breadcrumb {
          font-size: 12px;
          color: #91a0b5;
        }

        .admin-breadcrumb strong {
          color: #354863;
          font-weight: 700;
        }

        .admin-top-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .admin-live {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 8px 12px;
          background: #eafaf2;
          color: #168452;
          border-radius: 30px;
          font-size: 11px;
          font-weight: 700;
        }

        .admin-live-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #20b875;
          box-shadow: 0 0 0 4px #20b87520;
        }

        .admin-avatar {
          width: 37px;
          height: 37px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          background: #e9f0ff;
          color: #245fd1;
          font-size: 15px;
          font-weight: 800;
        }

        .admin-page-title {
          font-family: Manrope, sans-serif;
          font-size: clamp(23px, 3vw, 30px);
          letter-spacing: -1px;
          font-weight: 800;
          color: #172b4d;
          margin: 0 0 7px;
        }

        .admin-page-subtitle {
          color: #8190a6;
          font-size: 13px;
          margin: 0 0 25px;
        }

        .admin-summary-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 23px;
        }

        .admin-summary-card {
          background: #fff;
          border: 1px solid #e9eef6;
          border-radius: 15px;
          padding: 18px;
          min-width: 0;
          box-shadow: 0 3px 12px #1c355508;
          transition: transform .2s, box-shadow .2s;
        }

        .admin-summary-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 25px #1c355510;
        }

        .summary-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 5px;
          margin-bottom: 18px;
        }

        .summary-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          background: #edf3ff;
          color: #2765e4;
          font-size: 19px;
          font-weight: 800;
        }

        .summary-indicator {
          font-size: 9px;
          color: #25875d;
          background: #eaf8f0;
          padding: 5px 7px;
          border-radius: 20px;
          font-weight: 700;
        }

        .summary-label {
          font-size: 11px;
          color: #8290a5;
          margin: 0 0 7px;
          font-weight: 600;
        }

        .admin-summary-card h2 {
          font-family: Manrope, sans-serif;
          font-size: 27px;
          margin: 0;
          color: #1c2f4d;
          font-weight: 800;
          letter-spacing: -.7px;
        }

        .summary-description {
          color: #a1adbd;
          font-size: 10px;
          margin: 7px 0 0;
        }

        .admin-panel {
          background: #fff;
          border: 1px solid #e8edf5;
          border-radius: 16px;
          padding: 22px;
          box-shadow: 0 3px 12px #1c355506;
          min-width: 0;
          margin-bottom: 22px;
        }

        .admin-overview-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(270px, .8fr);
          gap: 19px;
        }

        .panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 20px;
        }

        .panel-heading h3 {
          font-family: Manrope, sans-serif;
          font-size: 15px;
          font-weight: 800;
          color: #263954;
          margin: 0;
        }

        .panel-heading span {
          color: #9aa7b8;
          font-size: 11px;
        }

        .status-chart-list {
          display: flex;
          flex-direction: column;
          gap: 17px;
        }

        .status-chart-row {
          display: grid;
          grid-template-columns: 105px minmax(50px, 1fr) 30px;
          gap: 12px;
          align-items: center;
        }

        .status-chart-label {
          color: #66778f;
          font-size: 11px;
          font-weight: 600;
          overflow-wrap: anywhere;
        }

        .status-chart-track {
          height: 9px;
          background: #eef2f8;
          border-radius: 20px;
          overflow: hidden;
        }

        .status-chart-fill {
          height: 100%;
          background: linear-gradient(90deg, #4d8bff, #2463eb);
          border-radius: 20px;
          min-width: 3px;
        }

        .status-chart-count {
          font-size: 11px;
          color: #344a68;
          font-weight: 800;
          text-align: right;
        }

        .overview-highlight {
          background: linear-gradient(145deg, #1e5fd8, #347ff5);
          color: white;
          border-radius: 14px;
          padding: 21px;
          min-height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
          position: relative;
        }

        .overview-highlight::after {
          content: "";
          position: absolute;
          width: 170px;
          height: 170px;
          border: 1px solid #ffffff25;
          border-radius: 50%;
          right: -65px;
          top: -65px;
          box-shadow: 0 0 0 22px #ffffff0c, 0 0 0 45px #ffffff08;
        }

        .overview-highlight small {
          color: #d6e5ff;
          font-size: 11px;
          font-weight: 600;
        }

        .overview-highlight h2 {
          font-family: Manrope, sans-serif;
          font-size: 38px;
          margin: 9px 0 4px;
          letter-spacing: -1px;
        }

        .overview-highlight p {
          color: #dce9ff;
          font-size: 11px;
          margin: 0;
        }

        .overview-highlight .highlight-bottom {
          border-top: 1px solid #ffffff35;
          margin-top: 25px;
          padding-top: 14px;
          font-size: 11px;
          color: #e2edff;
        }

        .section-heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 15px;
          margin: 5px 0 22px;
        }

        .section-eyebrow {
          display: block;
          color: #3473e5;
          font-size: 10px;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          font-weight: 800;
          margin-bottom: 7px;
        }

        .section-heading h2 {
          font-family: Manrope, sans-serif;
          color: #1c2f4d;
          font-size: 25px;
          letter-spacing: -.7px;
          margin: 0 0 6px;
        }

        .section-heading p {
          color: #8a99ad;
          font-size: 12px;
          margin: 0;
        }

        .record-count {
          white-space: nowrap;
          padding: 8px 12px;
          background: #eaf1ff;
          color: #2863d2;
          border-radius: 9px;
          font-size: 11px;
          font-weight: 700;
        }

        .admin-table-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 17px;
          flex-wrap: wrap;
        }

        .admin-search {
          display: flex;
          align-items: center;
          gap: 9px;
          border: 1px solid #e5ebf3;
          background: #fbfcfe;
          border-radius: 10px;
          padding: 0 12px;
          width: min(100%, 390px);
          height: 42px;
          transition: border .2s, box-shadow .2s;
        }

        .admin-search:focus-within {
          border-color: #8bb2ff;
          box-shadow: 0 0 0 3px #2463eb12;
        }

        .admin-search > span {
          font-size: 21px;
          color: #8192a9;
        }

        .admin-search input {
          flex: 1;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: #263954;
          font: inherit;
          font-size: 12px;
        }

        .admin-search input::placeholder {
          color: #a6b1c0;
        }

        .admin-search button {
          border: 0;
          background: transparent;
          color: #8392a7;
          font-size: 20px;
          cursor: pointer;
        }

        .admin-table-info {
          color: #98a5b6;
          font-size: 11px;
        }

        .admin-table-wrap {
          width: 100%;
          overflow-x: auto;
          border: 1px solid #e9eef5;
          border-radius: 11px;
        }

        .admin-table {
          width: 100%;
          min-width: 850px;
          border-collapse: separate;
          border-spacing: 0;
          text-align: left;
          font-size: 11px;
        }

        .admin-table th {
          background: #f6f8fc;
          color: #708199;
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: .45px;
          font-weight: 800;
          padding: 14px 13px;
          white-space: nowrap;
          border-bottom: 1px solid #e8edf4;
        }

        .admin-table td {
          color: #52647c;
          padding: 14px 13px;
          border-bottom: 1px solid #eff2f6;
          vertical-align: middle;
          line-height: 1.5;
        }

        .admin-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .admin-table tbody tr:hover {
          background: #f8faff;
        }

        .table-primary {
          color: #263d5e;
          font-weight: 700;
        }

        .table-secondary {
          display: block;
          color: #9aa7b8;
          font-size: 10px;
          margin-top: 3px;
          font-weight: 400;
        }

        .status-badge {
          display: inline-flex;
          align-items: center;
          border-radius: 20px;
          padding: 5px 9px;
          font-size: 9px;
          font-weight: 800;
          white-space: nowrap;
        }

        .status-success {
          color: #168353;
          background: #e9f8f0;
        }

        .status-warning {
          color: #a76b0c;
          background: #fff5df;
        }

        .status-danger {
          color: #c34c55;
          background: #fff0f0;
        }

        .status-neutral {
          color: #64748b;
          background: #eff2f6;
        }

        .admin-message,
        .admin-empty {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 38px 15px;
          color: #8796aa;
          font-size: 12px;
          text-align: center;
        }

        .admin-error {
          padding: 16px;
          border: 1px solid #ffd9d9;
          background: #fff5f5;
          color: #b83d48;
          border-radius: 10px;
          font-size: 12px;
        }

        .loading-spinner {
          width: 18px;
          height: 18px;
          border: 2px solid #dce7f7;
          border-top-color: #2868e8;
          border-radius: 50%;
          animation: admin-spin .8s linear infinite;
        }

        @keyframes admin-spin {
          to { transform: rotate(360deg); }
        }

        .admin-full-loading,
        .admin-full-error {
          min-height: 70vh;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 12px;
          color: #718096;
          font-family: 'DM Sans', sans-serif;
        }

        .admin-full-error h2 {
          color: #263954;
        }

        .admin-full-error button {
          padding: 10px 18px;
          border: 0;
          border-radius: 9px;
          background: #2463eb;
          color: white;
          cursor: pointer;
        }

        .admin-rating {
          color: #e5a323;
          font-weight: 800;
          white-space: nowrap;
        }

        .admin-booking-code {
          color: #2863d2;
          font-weight: 800;
          white-space: nowrap;
        }

        .admin-recent-table {
          min-width: 600px;
        }

        .admin-mobile-title {
          display: none;
        }

        @media (max-width: 1250px) {
          .admin-summary-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 900px) {
          .admin-sidebar {
            width: 215px;
          }

          .admin-main {
            padding: 0 20px 35px;
          }

          .admin-overview-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 650px) {
          .homegenix-admin {
            display: block;
          }

          .admin-sidebar {
            width: 100%;
            min-height: auto;
            padding: 13px;
            border-right: 0;
            border-bottom: 1px solid var(--admin-border);
          }

          .admin-brand {
            padding: 3px 5px 13px;
          }

          .admin-nav-label,
          .admin-sidebar-bottom {
            display: none;
          }

          .admin-nav {
            flex-direction: row;
            overflow-x: auto;
            padding-bottom: 4px;
          }

          .admin-nav button {
            width: auto;
            flex-shrink: 0;
            padding: 10px 12px;
            font-size: 11px;
          }

          .admin-nav-icon {
            display: none;
          }

          .admin-main {
            padding: 0 14px 30px;
          }

          .admin-topbar {
            min-height: 62px;
            margin-bottom: 22px;
          }

          .admin-summary-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .admin-summary-card {
            padding: 14px;
          }

          .admin-summary-card h2 {
            font-size: 23px;
          }

          .summary-indicator {
            display: none;
          }

          .section-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .admin-panel {
            padding: 15px;
          }

          .admin-mobile-title {
            display: block;
          }
        }
      `}</style>

      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">H</div>
          <div>
            <div className="admin-brand-name">HOMEGENIX</div>
            <div className="admin-brand-sub">ADMINISTRATION</div>
          </div>
        </div>

        <div className="admin-nav-label">MAIN MENU</div>

        <nav className="admin-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={activeSection === item.id ? "active" : ""}
              onClick={() => setActiveSection(item.id)}
            >
              <span className="admin-nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-secure-card">
            <strong>◈ Secure Admin Area</strong>
            <p>Monitoring access is restricted to authorized HOMEGENIX administrators.</p>
          </div>

          <button
            type="button"
            className="admin-logout-button"
            onClick={handleAdminLogout}
            disabled={loggingOut}
          >
            <span aria-hidden="true">↪</span>
            {loggingOut ? "Signing out..." : "Logout"}
          </button>
          {logoutError && <p className="admin-logout-error">{logoutError}</p>}
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            HOMEGENIX <span> / </span>
            <strong>
              {NAV_ITEMS.find((item) => item.id === activeSection)?.label}
            </strong>
          </div>

          <div className="admin-top-right">
            <div className="admin-live">
              <span className="admin-live-dot" />
              Connected
            </div>
            <div className="admin-avatar">A</div>
          </div>
        </header>

        {/* OVERVIEW */}
        {activeSection === "overview" && (
          <>
            <h1 className="admin-page-title">Dashboard Overview</h1>
            <p className="admin-page-subtitle">
              Monitor your HOMEGENIX platform activity and performance.
            </p>

            <div className="admin-summary-grid">
              <SummaryCard
                icon="♙"
                label="Total Users"
                value={dashboardData?.total_users}
                description="Registered customer accounts"
              />
              <SummaryCard
                icon="⚒"
                label="Total Workers"
                value={dashboardData?.total_workers}
                description="Registered service professionals"
              />
              <SummaryCard
                icon="▤"
                label="Total Bookings"
                value={dashboardData?.total_bookings}
                description="All platform bookings"
              />
              <SummaryCard
                icon="★"
                label="Total Reviews"
                value={dashboardData?.total_reviews}
                description="Customer-submitted reviews"
              />
              <SummaryCard
                icon="✦"
                label="Average Rating"
                value={`${Number(dashboardData?.average_rating || 0).toFixed(1)} / 5`}
                description="Average customer rating"
              />
            </div>

            <div className="admin-overview-grid">
              <section className="admin-panel">
                <div className="panel-heading">
                  <h3>Booking Status Overview</h3>
                  <span>{statusTotal} total bookings</span>
                </div>

                {statusEntries.length === 0 ? (
                  <EmptyMessage text="No booking status information available." />
                ) : (
                  <div className="status-chart-list">
                    {statusEntries.map(([status, count]) => (
                      <div className="status-chart-row" key={status}>
                        <span className="status-chart-label">
                          {status.replaceAll("_", " ")}
                        </span>
                        <div className="status-chart-track">
                          <div
                            className="status-chart-fill"
                            style={{
                              width: `${statusTotal ? (Number(count) / statusTotal) * 100 : 0}%`,
                            }}
                          />
                        </div>
                        <span className="status-chart-count">{count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="overview-highlight">
                <div>
                  <small>PLATFORM PERFORMANCE</small>
                  <h2>
                    {Number(dashboardData?.average_rating || 0).toFixed(1)}
                    <span style={{ fontSize: 19 }}> / 5 ★</span>
                  </h2>
                  <p>Average customer satisfaction rating</p>
                </div>
                <div className="highlight-bottom">
                  Based on {dashboardData?.total_reviews || 0} customer reviews
                </div>
              </section>
            </div>

            <section className="admin-panel">
              <div className="panel-heading">
                <h3>Recent Bookings</h3>
                <button
                  onClick={() => setActiveSection("bookings")}
                  style={{
                    border: 0,
                    background: "#edf3ff",
                    color: "#2863d2",
                    padding: "8px 12px",
                    borderRadius: 8,
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  View all bookings →
                </button>
              </div>

              {recentBookings.length === 0 ? (
                <EmptyMessage text="No recent bookings available." />
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table admin-recent-table">
                    <thead>
                      <tr>
                        <th>Booking Reference</th>
                        <th>Customer</th>
                        <th>Worker</th>
                        <th>Service</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentBookings.map((booking) => (
                        <tr key={booking.id}>
                          <td className="admin-booking-code">
                            {booking.booking_code || booking.id}
                          </td>
                          <td className="table-primary">
                            {booking.customer_name || "—"}
                          </td>
                          <td>{booking.worker_name || "Not assigned"}</td>
                          <td>{booking.service || "—"}</td>
                          <td className="table-primary">
                            {money(booking.amount)}
                          </td>
                          <td>
                            <StatusBadge value={booking.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* USERS */}
        {activeSection === "users" && (
          <>
            <SectionHeader
              eyebrow="CUSTOMER ACCOUNTS"
              title="Users Monitoring"
              description="View registered customers and their account information."
              count={filteredUsers.length}
            />

            <section className="admin-panel">
              <div className="admin-table-toolbar">
                <SearchBox
                  value={userSearch}
                  onChange={setUserSearch}
                  placeholder="Search by name or email..."
                />
                <span className="admin-table-info">
                  {filteredUsers.length} of {users.length} users
                </span>
              </div>

              {usersLoading ? (
                <LoadingMessage text="Loading users..." />
              ) : usersError ? (
                <ErrorMessage message={usersError} />
              ) : filteredUsers.length === 0 ? (
                <EmptyMessage text="No users found." />
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Registration Date</th>
                        <th>Account Type</th>
                        <th>Profession</th>
                        <th>Rating</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((user) => (
                        <tr key={user.user_id}>
                          <td className="table-primary">{user.name || "—"}</td>
                          <td>{user.email || "Not available"}</td>
                          <td>{formatDate(user.created_at)}</td>
                          <td>
                            <StatusBadge
                              value={
                                user.has_worker_profile
                                  ? "Customer + Worker"
                                  : "Customer"
                              }
                            />
                          </td>
                          <td>{user.profession || "—"}</td>
                          <td>
                            {user.has_worker_profile ? (
                              <span className="admin-rating">
                                ★ {user.worker_rating ?? 0}
                                <span className="table-secondary">
                                  {user.worker_total_reviews ?? 0} reviews
                                </span>
                              </span>
                            ) : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* WORKERS */}
        {activeSection === "workers" && (
          <>
            <SectionHeader
              eyebrow="SERVICE PROFESSIONALS"
              title="Workers Monitoring"
              description="Monitor worker profiles, experience, availability and ratings."
              count={filteredWorkers.length}
            />

            <section className="admin-panel">
              <div className="admin-table-toolbar">
                <SearchBox
                  value={workerSearch}
                  onChange={setWorkerSearch}
                  placeholder="Search name, email, profession or location..."
                />
                <span className="admin-table-info">
                  {filteredWorkers.length} of {workers.length} workers
                </span>
              </div>

              {workersLoading ? (
                <LoadingMessage text="Loading workers..." />
              ) : workersError ? (
                <ErrorMessage message={workersError} />
              ) : filteredWorkers.length === 0 ? (
                <EmptyMessage text="No workers found." />
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Worker</th>
                        <th>Email</th>
                        <th>Profession</th>
                        <th>Experience</th>
                        <th>Location</th>
                        <th>Availability</th>
                        <th>Rating</th>
                        <th>Reviews</th>
                        <th>Registration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredWorkers.map((worker) => (
                        <tr key={worker.worker_id}>
                          <td className="table-primary">
                            {worker.name || "—"}
                          </td>
                          <td>{worker.email || "—"}</td>
                          <td>{worker.profession || "—"}</td>
                          <td>
                            {worker.experience
                              ? `${worker.experience} years`
                              : "—"}
                          </td>
                          <td>{worker.location || "—"}</td>
                          <td>
                            <StatusBadge
                              value={
                                worker.available ? "Available" : "Unavailable"
                              }
                            />
                          </td>
                          <td className="admin-rating">
                            ★ {worker.rating ?? 0}
                          </td>
                          <td>{worker.total_reviews ?? 0}</td>
                          <td>{formatDate(worker.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* BOOKINGS */}
        {activeSection === "bookings" && (
          <>
            <SectionHeader
              eyebrow="SERVICE REQUESTS"
              title="Bookings Monitoring"
              description="Review booking details, customer requests and payment status."
              count={filteredBookings.length}
            />

            <section className="admin-panel">
              <div className="admin-table-toolbar">
                <SearchBox
                  value={bookingSearch}
                  onChange={setBookingSearch}
                  placeholder="Search booking, customer, worker, service or status..."
                />
                <span className="admin-table-info">
                  {filteredBookings.length} of {bookings.length} bookings
                </span>
              </div>

              {bookingsLoading ? (
                <LoadingMessage text="Loading bookings..." />
              ) : bookingsError ? (
                <ErrorMessage message={bookingsError} />
              ) : filteredBookings.length === 0 ? (
                <EmptyMessage text="No bookings found." />
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table" style={{ minWidth: 1550 }}>
                    <thead>
                      <tr>
                        <th>Booking Reference</th>
                        <th>Customer</th>
                        <th>Customer Email</th>
                        <th>Worker</th>
                        <th>Worker Email</th>
                        <th>Service</th>
                        <th>Problem</th>
                        <th>Location</th>
                        <th>Amount</th>
                        <th>Tip</th>
                        <th>Preferred Date</th>
                        <th>Preferred Time</th>
                        <th>Status</th>
                        <th>Payment</th>
                        <th>Booking Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((booking) => (
                        <tr key={booking.booking_id}>
                          <td className="admin-booking-code">
                            {booking.booking_code || booking.booking_id}
                          </td>
                          <td className="table-primary">
                            {booking.customer_name || "—"}
                          </td>
                          <td>{booking.customer_email || "—"}</td>
                          <td>{booking.worker_name || "Not assigned"}</td>
                          <td>{booking.worker_email || "—"}</td>
                          <td>{booking.service || "—"}</td>
                          <td>{booking.problem || "—"}</td>
                          <td>{booking.location || "—"}</td>
                          <td className="table-primary">
                            {money(booking.amount)}
                          </td>
                          <td>{money(booking.tip)}</td>
                          <td>{formatDate(booking.preferred_date)}</td>
                          <td>{booking.preferred_time || "—"}</td>
                          <td>
                            <StatusBadge value={booking.status} />
                          </td>
                          <td>
                            <StatusBadge value={booking.payment_status} />
                          </td>
                          <td>{formatDate(booking.created_at, true)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
        {/* PAYMENT MONITORING */}
        {activeSection === "payments" && (
          <>
            <SectionHeader
              eyebrow="FINANCIAL MONITORING"
              title="Payment Monitoring"
              description="Track customer payments, recorded worker earnings and payment status."
              count={paymentBookings.length}
            />

            {bookingsLoading ? (
              <LoadingMessage text="Loading payment records..." />
            ) : bookingsError ? (
              <ErrorMessage message={bookingsError} />
            ) : (
              <>
                <div className="admin-summary-grid">
                  <SummaryCard
                    icon="₹"
                    label="Total Paid"
                    value={money(paymentSummary.paidTotal)}
                    description={`${paymentSummary.paidCount} paid bookings`}
                  />

                  <SummaryCard
                    icon="◷"
                    label="Total Unpaid"
                    value={money(paymentSummary.unpaidTotal)}
                    description={`${paymentSummary.unpaidCount} unpaid bookings`}
                  />

                  <SummaryCard
                    icon="↗"
                    label="Service Amount"
                    value={money(paymentSummary.paidServiceAmount)}
                    description="From paid bookings"
                  />

                  <SummaryCard
                    icon="＋"
                    label="Tips Received"
                    value={money(paymentSummary.paidTips)}
                    description="Tips in paid bookings"
                  />
                </div>

                <section className="admin-panel">
                  <div className="panel-heading">
                    <h3>Payment Status Alerts</h3>
                    <span>
                      {paymentSummary.completedUnpaid} alerts
                    </span>
                  </div>

                  {paymentSummary.completedUnpaid > 0 ? (
                    <div
                      style={{
                        padding: "15px 18px",
                        borderRadius: 12,
                        background: "#fff5ed",
                        border: "1px solid #ffd9bd",
                        color: "#a64b16",
                        fontSize: 13,
                        lineHeight: 1.6,
                      }}
                    >
                      <strong>
                        Attention: {paymentSummary.completedUnpaid} completed
                        booking(s) are not marked as paid.
                      </strong>
                      <p style={{ margin: "5px 0 0" }}>
                        Please review these records and verify their payment
                        status.
                      </p>
                    </div>
                  ) : (
                    <EmptyMessage text="No completed bookings with an unpaid payment status." />
                  )}
                </section>

                <section className="admin-panel">
                  <div className="panel-heading">
                    <h3>Customer Payments & Worker Earnings</h3>
                    <span>
                      {paymentBookings.length} payment records
                    </span>
                  </div>

                  {paymentBookings.length === 0 ? (
                    <EmptyMessage text="No paid or unpaid payment records are available." />
                  ) : (
                    <div className="admin-table-wrap">
                      <table
                        className="admin-table"
                        style={{ minWidth: 1100 }}
                      >
                        <thead>
                          <tr>
                            <th>Booking Reference</th>
                            <th>Customer</th>
                            <th>Worker</th>
                            <th>Service</th>
                            <th>Service Amount</th>
                            <th>Tip</th>
                            <th>Total Payment</th>
                            <th>Payment Status</th>
                            <th>Booking Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {paymentBookings.map((booking) => (
                            <tr key={booking.booking_id}>
                              <td className="admin-booking-code">
                                {booking.booking_code || booking.booking_id}
                              </td>

                              <td className="table-primary">
                                {booking.customer_name || "—"}
                              </td>

                              <td>
                                {booking.worker_name || "Not assigned"}
                              </td>

                              <td>{booking.service || "—"}</td>

                              <td>{money(booking.amount)}</td>

                              <td>{money(booking.tip)}</td>

                              <td className="table-primary">
                                {money(
                                  Number(booking.amount || 0) +
                                  Number(booking.tip || 0)
                                )}
                              </td>

                              <td>
                                <StatusBadge
                                  value={booking.payment_status}
                                />
                              </td>

                              <td>
                                <StatusBadge value={booking.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="admin-panel">
                  <div className="panel-heading">
                    <h3>Recorded Worker Earnings</h3>
                    <span>Paid bookings only</span>
                  </div>

                  <p
                    style={{
                      color: "#64748b",
                      fontSize: 12,
                      lineHeight: 1.6,
                      margin: "0 0 15px",
                    }}
                  >
                    This amount represents the service amounts and tips from
                    bookings marked as paid after worker confirmation. It does
                    not represent a separate HOMEGENIX bank payout.
                  </p>

                  <div className="admin-summary-grid">
                    <SummaryCard
                      icon="₹"
                      label="Recorded Earnings"
                      value={money(paymentSummary.paidTotal)}
                      description="Service amount + tips"
                    />
                  </div>
                </section>
              </>
            )}
          </>
        )}
        {/* REVIEWS */}
        {activeSection === "reviews" && (
          <>
            <SectionHeader
              eyebrow="CUSTOMER FEEDBACK"
              title="Reviews Monitoring"
              description="Monitor ratings and written feedback submitted by customers."
              count={filteredReviews.length}
            />

            <section className="admin-panel">
              <div className="admin-table-toolbar">
                <SearchBox
                  value={reviewSearch}
                  onChange={setReviewSearch}
                  placeholder="Search booking, customer, worker or review..."
                />
                <span className="admin-table-info">
                  {filteredReviews.length} of {reviews.length} reviews
                </span>
              </div>

              {reviewsLoading ? (
                <LoadingMessage text="Loading reviews..." />
              ) : reviewsError ? (
                <ErrorMessage message={reviewsError} />
              ) : filteredReviews.length === 0 ? (
                <EmptyMessage text="No reviews found." />
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table" style={{ minWidth: 1250 }}>
                    <thead>
                      <tr>
                        <th>Review ID</th>
                        <th>Booking Reference</th>
                        <th>Customer</th>
                        <th>Customer Email</th>
                        <th>Worker</th>
                        <th>Worker Email</th>
                        <th>Service</th>
                        <th>Rating</th>
                        <th>Written Review</th>
                        <th>Review Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReviews.map((review) => (
                        <tr key={review.review_id}>
                          <td className="table-secondary">
                            {review.review_id}
                          </td>
                          <td className="admin-booking-code">
                            {review.booking_code || review.booking_id || "—"}
                          </td>
                          <td className="table-primary">
                            {review.customer_name || "—"}
                          </td>
                          <td>{review.customer_email || "—"}</td>
                          <td>{review.worker_name || "—"}</td>
                          <td>{review.worker_email || "—"}</td>
                          <td>{review.service || "—"}</td>
                          <td className="admin-rating">
                            ★ {review.rating ?? "—"}
                          </td>
                          <td>{review.review || "No written review"}</td>
                          <td>{formatDate(review.created_at, true)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* USER AND WORKER SUPPORT QUERIES */}
        {activeSection === "queries" && <AdminQueries />}

        {/* REPORTS & EXPORT */}
        {activeSection === "reports" && (
          <>
            <SectionHeader
              eyebrow="PLATFORM ANALYTICS"
              title="Reports & Export"
              description="Generate monthly activity reports and export actual HOMEGENIX records."
            />

            {/* MONTH SELECTOR */}
            <section className="admin-panel">
              <div className="panel-heading">
                <h3>Monthly Report</h3>
                <span>Choose reporting month</span>
              </div>

              <div style={{ maxWidth: 280 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#64748b",
                    marginBottom: 8,
                  }}
                >
                  Select Month
                </label>

                <input
                  type="month"
                  value={reportMonth}
                  onChange={(e) => setReportMonth(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px",
                    border: "1px solid #dce5f1",
                    borderRadius: 10,
                    color: "#18263d",
                    fontSize: 13,
                    outline: "none",
                    background: "#fff",
                  }}
                />
              </div>
            </section>

            {/* MONTHLY DATA */}
            {(() => {
              const isInSelectedMonth = (dateValue) => {
                if (!dateValue || !reportMonth) return false;

                const date = new Date(dateValue);

                if (Number.isNaN(date.getTime())) return false;

                const month =
                  `${date.getFullYear()}-${String(
                    date.getMonth() + 1
                  ).padStart(2, "0")}`;

                return month === reportMonth;
              };

              const monthlyBookings = bookings.filter((booking) =>
                isInSelectedMonth(booking.created_at)
              );

              const monthlyReviews = reviews.filter((review) =>
                isInSelectedMonth(review.created_at)
              );

              const monthlyUsers = users.filter((user) =>
                isInSelectedMonth(user.created_at)
              );

              const monthlyWorkers = workers.filter((worker) =>
                isInSelectedMonth(worker.created_at)
              );

              const monthlyPaidBookings = monthlyBookings.filter(
                (booking) =>
                  String(booking.payment_status || "").toUpperCase() === "PAID"
              );

              const monthlyPaidAmount = monthlyPaidBookings.reduce(
                (sum, booking) =>
                  sum +
                  Number(booking.amount || 0) +
                  Number(booking.tip || 0),
                0
              );

              const monthlyAverageRating =
                monthlyReviews.length > 0
                  ? (
                      monthlyReviews.reduce(
                        (sum, review) => sum + Number(review.rating || 0),
                        0
                      ) / monthlyReviews.length
                    ).toFixed(1)
                  : "0.0";

              return (
                <>
                  <div className="admin-summary-grid">
                    <SummaryCard
                      icon="▤"
                      label="Monthly Bookings"
                      value={monthlyBookings.length}
                      description="Bookings created this month"
                    />

                    <SummaryCard
                      icon="₹"
                      label="Paid Amount"
                      value={money(monthlyPaidAmount)}
                      description="Paid bookings including tips"
                    />

                    <SummaryCard
                      icon="♙"
                      label="New Users"
                      value={monthlyUsers.length}
                      description="Users registered this month"
                    />

                    <SummaryCard
                      icon="⚒"
                      label="New Workers"
                      value={monthlyWorkers.length}
                      description="Workers registered this month"
                    />

                    <SummaryCard
                      icon="★"
                      label="New Reviews"
                      value={monthlyReviews.length}
                      description="Reviews submitted this month"
                    />

                    <SummaryCard
                      icon="✦"
                      label="Average Rating"
                      value={`${monthlyAverageRating} / 5`}
                      description="Monthly customer rating"
                    />
                  </div>

                  {/* MONTHLY REPORT EXPORT */}
                  <section className="admin-panel">
                    <div className="panel-heading">
                      <h3>Monthly Data Export</h3>
                      <span>{reportMonth}</span>
                    </div>

                    <p
                      style={{
                        color: "#64748b",
                        fontSize: 12,
                        lineHeight: 1.6,
                        marginBottom: 18,
                      }}
                    >
                      Export the records created during the selected month.
                    </p>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 12,
                      }}
                    >
                      <button
                        onClick={() =>
                          exportPDF(
                            "Monthly Users Report",
                            `HOMEGENIX_Users_${reportMonth}.pdf`,
                            monthlyUsers,
                            {
                              subtitle: "Monthly customer registrations",
                              period: reportMonth,
                            }
                          )
                        }
                        style={reportButtonStyle}
                      >
                        ↓ Monthly Users ({monthlyUsers.length})
                      </button>

                      <button
                        onClick={() =>
                          exportPDF(
                            "Monthly Workers Report",
                            `HOMEGENIX_Workers_${reportMonth}.pdf`,
                            monthlyWorkers,
                            {
                              subtitle: "Monthly worker registrations",
                              period: reportMonth,
                            }
                          )
                        }
                        style={reportButtonStyle}
                      >
                        ↓ Monthly Workers ({monthlyWorkers.length})
                      </button>

                      <button
                        onClick={() =>
                          exportPDF(
                            "Monthly Bookings Report",
                            `HOMEGENIX_Bookings_${reportMonth}.pdf`,
                            monthlyBookings,
                            {
                              subtitle: "Bookings created during the selected month",
                              period: reportMonth,
                            }
                          )
                        }
                        style={reportButtonStyle}
                      >
                        ↓ Monthly Bookings ({monthlyBookings.length})
                      </button>

                      <button
                        onClick={() =>
                          exportPDF(
                            "Monthly Reviews Report",
                            `HOMEGENIX_Reviews_${reportMonth}.pdf`,
                            monthlyReviews,
                            {
                              subtitle: "Customer reviews submitted during the selected month",
                              period: reportMonth,
                            }
                          )
                        }
                        style={reportButtonStyle}
                      >
                        ↓ Monthly Reviews ({monthlyReviews.length})
                      </button>

                      <button
                        onClick={() =>
                          exportPDF(
                            "Monthly Payments Report",
                            `HOMEGENIX_Payments_${reportMonth}.pdf`,
                            monthlyPaidBookings,
                            {
                              subtitle: `Paid bookings · Total received ${money(monthlyPaidAmount)}`,
                              period: reportMonth,
                            }
                          )
                        }
                        style={reportButtonStyle}
                      >
                        ↓ Monthly Payments ({monthlyPaidBookings.length})
                      </button>
                    </div>
                  </section>
                </>
              );
            })()}

            {/* FULL DATA EXPORT */}
            <section className="admin-panel">
              <div className="panel-heading">
                <h3>Complete Platform Data</h3>
                <span>All available records</span>
              </div>

              <p
                style={{
                  color: "#64748b",
                  fontSize: 12,
                  lineHeight: 1.6,
                  marginBottom: 18,
                }}
              >
                Download complete records from the existing Supabase
                admin data sources as professionally formatted PDF reports.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                  gap: 14,
                }}
              >
                <button
                  onClick={() =>
                    exportPDF("Complete Users Report", "HOMEGENIX_All_Users.pdf", users, {
                      subtitle: "All registered customer accounts",
                      period: "All available records",
                    })
                  }
                  style={reportButtonStyle}
                >
                  ↓ Export Users ({users.length})
                </button>

                <button
                  onClick={() =>
                    exportPDF("Complete Workers Report", "HOMEGENIX_All_Workers.pdf", workers, {
                      subtitle: "All registered service professionals",
                      period: "All available records",
                    })
                  }
                  style={reportButtonStyle}
                >
                  ↓ Export Workers ({workers.length})
                </button>

                <button
                  onClick={() =>
                    exportPDF("Complete Bookings Report", "HOMEGENIX_All_Bookings.pdf", bookings, {
                      subtitle: "All platform booking records",
                      period: "All available records",
                    })
                  }
                  style={reportButtonStyle}
                >
                  ↓ Export Bookings ({bookings.length})
                </button>

                <button
                  onClick={() =>
                    exportPDF("Complete Reviews Report", "HOMEGENIX_All_Reviews.pdf", reviews, {
                      subtitle: "All customer-submitted reviews",
                      period: "All available records",
                    })
                  }
                  style={reportButtonStyle}
                >
                  ↓ Export Reviews ({reviews.length})
                </button>

                <button
                  onClick={() =>
                    exportPDF(
                      "Complete Payments Report",
                      "HOMEGENIX_All_Payments.pdf",
                      paymentBookings,
                      {
                        subtitle: "All bookings with recorded PAID or UNPAID payment status",
                        period: "All available records",
                      }
                    )
                  }
                  style={reportButtonStyle}
                >
                  ↓ Export Payments ({paymentBookings.length})
                </button>
              </div>
            </section>
          </>
        )}


        <footer
          style={{
            textAlign: "center",
            padding: "15px 0 5px",
            color: "#a0acbc",
            fontSize: 10,
          }}
        >
          HOMEGENIX ADMINISTRATION · PLATFORM MONITORING
        </footer>
      </main>
    </div>
  );
}