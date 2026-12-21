
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import {
  ArrowLeft,
  Wallet,
  TrendingUp,
  BriefcaseBusiness,
  CalendarDays,
  IndianRupee,
  Sparkles,
  Search,
  CheckCircle,
  UserRound,
  ArrowRight,
  Gift,
  Download,
  Activity,
  Award,
  ChartNoAxesCombined,
  Target,
  FileSpreadsheet,
} from "lucide-react";

import { useApp } from "../context/AppContext";

const getEarning = (booking) =>
  Number(booking.amount || 0) + Number(booking.tip || 0);

const getCompletionDate = (booking) => {
  const value =
    booking.completedAt ||
    booking.updatedAt ||
    booking.createdAt ||
    booking.date;

  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

const getStartOfDay = (date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};

const getStartOfMonth = (date) =>
  new Date(date.getFullYear(), date.getMonth(), 1);

const getWeekday = (date) =>
  date.toLocaleDateString("en-IN", { weekday: "short" });

const getMonthLabel = (date) =>
  date.toLocaleDateString("en-IN", { month: "short" });

export default function WorkerEarnings() {
  const navigate = useNavigate();
  const { user, bookings } = useApp();

  const [activeRange, setActiveRange] = useState("7d");
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const workerProfile = user?.workerProfile || {};

  const hasWorkerProfile = Boolean(
    workerProfile.name?.trim() &&
    workerProfile.profession?.trim()
  );

  const workerId =
    workerProfile.id ||
    user?.id ||
    user?.username ||
    user?.email;

  const workerName =
    workerProfile.name?.trim() ||
    user?.name?.trim() ||
    user?.username?.trim() ||
    "Worker";

  const now = new Date();
  const todayStart = getStartOfDay(now);

  const belongsToWorker = (booking) => {
    const assignedWorkerId =
      booking.workerId || booking.worker?.id;

    const assignedWorkerName =
      typeof booking.worker === "string"
        ? booking.worker
        : booking.worker?.name;

    return (
      (assignedWorkerId &&
        workerId &&
        String(assignedWorkerId) === String(workerId)) ||
      assignedWorkerName === workerName
    );
  };

  // COMPLETED BOOKINGS
  const completedJobs = useMemo(() => {
    if (!hasWorkerProfile) return [];

    return bookings
      .filter(
        (booking) =>
          belongsToWorker(booking) &&
          ["COMPLETED", "CLOSED"].includes(booking.status)
      )
      .sort((a, b) => {
        const dateA = getCompletionDate(a)?.getTime() || 0;
        const dateB = getCompletionDate(b)?.getTime() || 0;
        return dateB - dateA;
      });
  }, [bookings, workerId, workerName, hasWorkerProfile]);

  // EARNINGS TOTALS
  const serviceIncome = completedJobs.reduce(
    (total, booking) => total + Number(booking.amount || 0),
    0
  );

  const totalTips = completedJobs.reduce(
    (total, booking) => total + Number(booking.tip || 0),
    0
  );

  const totalEarnings = serviceIncome + totalTips;

  const dailyJobs = completedJobs.filter((booking) => {
    const date = getCompletionDate(booking);
    return date && date >= todayStart && date <= now;
  });

  const dailyEarnings = dailyJobs.reduce(
    (total, booking) => total + getEarning(booking),
    0
  );

  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - 6);

  const weeklyEarnings = completedJobs
    .filter((booking) => {
      const date = getCompletionDate(booking);
      return date && date >= weekStart && date <= now;
    })
    .reduce((total, booking) => total + getEarning(booking), 0);

  const monthStart = getStartOfMonth(now);

  const monthlyEarnings = completedJobs
    .filter((booking) => {
      const date = getCompletionDate(booking);
      return date && date >= monthStart && date <= now;
    })
    .reduce((total, booking) => total + getEarning(booking), 0);

  const averageEarning =
    completedJobs.length > 0
      ? totalEarnings / completedJobs.length
      : 0;

  // CHART DATA
  const chartData = useMemo(() => {
    const buckets = [];

    if (activeRange === "7d") {
      for (let i = 6; i >= 0; i--) {
        const date = new Date(todayStart);
        date.setDate(date.getDate() - i);

        buckets.push({
          key: date.toDateString(),
          label: getWeekday(date),
          date,
          service: 0,
          tips: 0,
          jobs: 0,
        });
      }
    } else if (activeRange === "30d") {
      for (let i = 29; i >= 0; i--) {
        const date = new Date(todayStart);
        date.setDate(date.getDate() - i);

        buckets.push({
          key: date.toDateString(),
          label:
            date.getDate() === 1 || i === 0
              ? `${date.getDate()} ${getMonthLabel(date)}`
              : `${date.getDate()}`,
          date,
          service: 0,
          tips: 0,
          jobs: 0,
        });
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const date = new Date(
          now.getFullYear(),
          now.getMonth() - i,
          1
        );

        buckets.push({
          key: `${date.getFullYear()}-${date.getMonth()}`,
          label: getMonthLabel(date),
          date,
          service: 0,
          tips: 0,
          jobs: 0,
        });
      }
    }

    completedJobs.forEach((booking) => {
      const date = getCompletionDate(booking);
      if (!date) return;

      let bucket;

      if (activeRange === "7d" || activeRange === "30d") {
        bucket = buckets.find(
          (item) =>
            item.key === getStartOfDay(date).toDateString()
        );
      } else {
        bucket = buckets.find(
          (item) =>
            item.date.getFullYear() === date.getFullYear() &&
            item.date.getMonth() === date.getMonth()
        );
      }

      if (bucket) {
        bucket.service += Number(booking.amount || 0);
        bucket.tips += Number(booking.tip || 0);
        bucket.jobs += 1;
      }
    });

    return buckets;
  }, [completedJobs, activeRange]);

  const maxChartValue = Math.max(
    ...chartData.map((item) => item.service + item.tips),
    1
  );

  const chartTotal = chartData.reduce(
    (total, item) => total + item.service + item.tips,
    0
  );

  const chartJobs = chartData.reduce(
    (total, item) => total + item.jobs,
    0
  );

  const chartPoints = chartData.map((item, index) => ({
    x:
      chartData.length > 1
        ? (index / (chartData.length - 1)) * 100
        : 50,
    y:
      100 -
      ((item.service + item.tips) / maxChartValue) * 82,
  }));

  const linePath = chartPoints
    .map((point, index) =>
      `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const areaPath = chartPoints.length
    ? `${linePath} L 100 100 L 0 100 Z`
    : "";

  // TOP SERVICES
  const topServices = useMemo(() => {
    const grouped = {};

    completedJobs.forEach((booking) => {
      const name = booking.service || "Other Services";

      if (!grouped[name]) {
        grouped[name] = {
          name,
          amount: 0,
          jobs: 0,
        };
      }

      grouped[name].amount += getEarning(booking);
      grouped[name].jobs += 1;
    });

    return Object.values(grouped)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }, [completedJobs]);

  const topServiceAmount = Math.max(
    ...topServices.map((item) => item.amount),
    1
  );

  // PAYMENT FILTERING
  const filteredJobs = useMemo(() => {
    return completedJobs.filter((booking) => {
      const date = getCompletionDate(booking);
      const query = searchTerm.toLowerCase();

      const matchesSearch =
        String(booking.service || "").toLowerCase().includes(query) ||
        String(booking.id || "").toLowerCase().includes(query);

      let matchesFilter = true;

      if (activeFilter === "today") {
        matchesFilter =
          date && date >= todayStart && date <= now;
      }

      if (activeFilter === "week") {
        matchesFilter =
          date && date >= weekStart && date <= now;
      }

      return matchesSearch && matchesFilter;
    });
  }, [completedJobs, activeFilter, searchTerm]);

  const formatDate = (booking) => {
    const date = getCompletionDate(booking);

    if (!date) return "Date unavailable";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // CSV EXPORT
  const downloadReport = () => {
    const rows = [
      [
        "Booking ID",
        "Service",
        "Completion Date",
        "Service Amount",
        "Customer Tip",
        "Total Earnings",
      ],
      ...completedJobs.map((booking) => [
        booking.id || "",
        booking.service || "",
        formatDate(booking),
        Number(booking.amount || 0),
        Number(booking.tip || 0),
        getEarning(booking),
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "HOMEGENIX-Earnings-Report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const rangeLabels = {
    "7d": "Last 7 days",
    "30d": "Last 30 days",
    "12m": "Last 12 months",
  };

  return (
    <div className="standalone-page worker-earnings-page">
      <style>{`
        .worker-earnings-page {
          --earn-bg: #080f20;
          --earn-border: rgba(133,179,232,.14);
          --earn-text: #eff6ff;
          --earn-muted: #91a5c1;
          min-height: 100vh;
          padding: 32px clamp(17px,4vw,60px) 70px;
          overflow: hidden;
          background:
            radial-gradient(ellipse at 8% 0%,rgba(33,116,210,.18),transparent 35%),
            radial-gradient(ellipse at 95% 20%,rgba(105,76,212,.14),transparent 35%),
            var(--earn-bg);
          color: var(--earn-text);
        }

        .worker-earnings-page *,
        .worker-earnings-page *::before,
        .worker-earnings-page *::after {
          box-sizing: border-box;
        }

        .earnings-container {
          width: 100%;
          max-width: 1450px;
          margin: 0 auto;
        }

        .worker-earnings-page .back-button,
        .earnings-export-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          min-height: 44px;
          padding: 11px 16px;
          border: 1px solid var(--earn-border);
          border-radius: 12px;
          background: rgba(20,38,64,.7);
          color: #d6eaff;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: .25s ease;
        }

        .worker-earnings-page .back-button:hover,
        .earnings-export-button:hover {
          transform: translateY(-2px);
          background: rgba(48,91,143,.4);
          border-color: rgba(100,181,255,.4);
        }

        .earnings-export-button {
          border-color: rgba(104,185,255,.28);
          background: rgba(47,105,169,.17);
          color: #b9ddff;
        }

        .earnings-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 30px;
        }

        .earnings-heading {
          margin-bottom: 28px;
        }

        .earnings-heading .eyebrow,
        .earnings-panel-kicker {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #83c8ff;
          font-size: 10px;
          font-weight: 850;
          letter-spacing: 1.7px;
        }

        .earnings-heading h1 {
          margin: 12px 0 9px;
          font-size: clamp(32px,4vw,48px);
          font-weight: 850;
          letter-spacing: -1.7px;
          color: #f5f9ff;
        }

        .earnings-heading p {
          margin: 0;
          color: #9db1cb;
          font-size: 14px;
          line-height: 1.7;
        }

        .worker-earnings-profile-alert {
          display: flex;
          align-items: center;
          gap: 18px;
          padding: 22px;
          margin-bottom: 25px;
          border: 1px solid rgba(106,179,255,.23);
          border-radius: 19px;
          background: linear-gradient(110deg,rgba(28,66,108,.55),rgba(17,33,57,.8));
        }

        .worker-earnings-profile-alert > svg {
          color: #8dcaff;
          flex-shrink: 0;
        }

        .worker-earnings-profile-alert div {
          flex: 1;
          min-width: 0;
        }

        .worker-earnings-profile-alert h3 {
          margin: 0 0 6px;
          font-size: 17px;
        }

        .worker-earnings-profile-alert p {
          margin: 0;
          color: var(--earn-muted);
          font-size: 13px;
          line-height: 1.6;
        }

        .worker-earnings-page .primary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 12px 18px;
          border: none;
          border-radius: 12px;
          background: linear-gradient(110deg,#a9ddff,#5da8ff);
          color: #07172c;
          font-size: 12px;
          font-weight: 850;
          cursor: pointer;
          white-space: nowrap;
          transition: .2s ease;
        }

        .worker-earnings-page .primary-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 9px 25px rgba(76,164,255,.22);
        }

        /* LARGE OUTER HERO BOX */

        .earnings-hero {
          position: relative;
          min-height: 300px;
          display: grid;
          grid-template-columns: minmax(0,1fr) 360px;
          align-items: center;
          gap: 28px;
          padding: 25px 30px;
          margin-bottom: 22px;
          overflow: hidden;
          border: 1px solid rgba(119,187,255,.25);
          border-radius: 27px;
          background:
            radial-gradient(circle at 10% 10%,rgba(87,173,255,.18),transparent 45%),
            linear-gradient(115deg,#142e51,#101d39 65%,#172345);
          box-shadow: 0 22px 65px rgba(0,0,0,.2);
        }

        .earnings-hero-content {
          position: relative;
          z-index: 2;
          align-self: center;
          max-width: 650px;
          min-width: 0;
          padding: 15px 10px;
        }

        .earnings-hero-label {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #a8d9ff;
          font-size: 11px;
          font-weight: 850;
          letter-spacing: 2px;
        }

        .earnings-hero-content h2 {
          margin: 18px 0 12px;
          color: white;
          font-size: clamp(42px,5vw,68px);
          line-height: 1.05;
          font-weight: 900;
          letter-spacing: -3px;
          overflow-wrap: anywhere;
          text-shadow: 0 5px 30px rgba(75,166,255,.2);
        }

        .earnings-hero-content > p {
          margin: 0;
          color: #b1c6e0;
          font-size: 13px;
          line-height: 1.7;
        }

        .earnings-hero-footer {
          display: flex;
          flex-wrap: wrap;
          gap: 11px;
          margin-top: 25px;
        }

        .earnings-hero-footer span {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 9px 12px;
          border: 1px solid rgba(160,206,255,.17);
          border-radius: 10px;
          background: rgba(5,20,40,.34);
          color: #d3eaff;
          font-size: 11px;
          font-weight: 700;
        }

        .earnings-hero-footer svg {
          color: #7edfc7;
        }

        /* SMALL VIDEO BOX INSIDE LARGE HERO */

        .earnings-hero-video {
          position: relative;
          width: 100%;
          height: 225px;
          min-height: 0;
          overflow: hidden;
          border: 1px solid rgba(156,207,255,.25);
          border-radius: 20px;
          background: #071326;
          box-shadow:
            0 12px 35px rgba(0,0,0,.28),
            0 0 25px rgba(73,153,238,.12);
        }

        .earnings-hero-video video {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
        }

        /* STATS */

        .earnings-stats {
          display: grid;
          grid-template-columns: repeat(4,minmax(0,1fr));
          gap: 15px;
          margin-bottom: 25px;
        }

        .earnings-stat-card {
          position: relative;
          min-width: 0;
          padding: 20px;
          overflow: hidden;
          border: 1px solid var(--earn-border);
          border-radius: 19px;
          background: linear-gradient(145deg,rgba(27,49,78,.88),rgba(14,27,48,.95));
          transition: .25s ease;
        }

        .earnings-stat-card:hover {
          transform: translateY(-5px);
          border-color: rgba(104,184,255,.4);
          box-shadow: 0 15px 35px rgba(0,0,0,.15);
        }

        .earnings-stat-card::after {
          content: "";
          position: absolute;
          width: 90px;
          height: 90px;
          right: -35px;
          top: -35px;
          border-radius: 50%;
          background: rgba(89,167,255,.08);
        }

        .earnings-stat-icon {
          width: 41px;
          height: 41px;
          display: grid;
          place-items: center;
          margin-bottom: 15px;
          border: 1px solid rgba(118,186,255,.18);
          border-radius: 13px;
          background: rgba(77,145,224,.15);
          color: #91ccff;
        }

        .earnings-stat-card > span {
          display: block;
          margin-bottom: 8px;
          color: #9eb3ce;
          font-size: 12px;
          font-weight: 650;
        }

        .earnings-stat-card strong {
          display: block;
          color: #f4f8ff;
          font-size: clamp(20px,2.1vw,26px);
          font-weight: 850;
          letter-spacing: -.8px;
          overflow-wrap: anywhere;
        }

        .earnings-stat-card small {
          display: block;
          margin-top: 8px;
          color: #7892b1;
          font-size: 11px;
        }

        /* PANELS */

        .earnings-panel {
          padding: 25px;
          margin-bottom: 23px;
          border: 1px solid var(--earn-border);
          border-radius: 22px;
          background: linear-gradient(145deg,rgba(19,35,59,.91),rgba(13,25,45,.95));
          box-shadow: 0 14px 40px rgba(0,0,0,.1);
        }

        .earnings-panel-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 18px;
          margin-bottom: 24px;
        }

        .earnings-panel-heading h2 {
          margin: 8px 0 7px;
          color: #f0f6ff;
          font-size: 21px;
          font-weight: 850;
          letter-spacing: -.6px;
        }

        .earnings-panel-heading p {
          margin: 0;
          color: #8fa6c2;
          font-size: 12px;
          line-height: 1.6;
        }

        /* CHART */

        .earnings-chart-panel {
          overflow: hidden;
        }

        .chart-controls {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 7px;
          padding: 5px;
          border: 1px solid rgba(137,178,224,.12);
          border-radius: 12px;
          background: rgba(6,17,32,.42);
        }

        .chart-controls button {
          padding: 9px 12px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: #8da4c1;
          font-size: 11px;
          font-weight: 750;
          cursor: pointer;
        }

        .chart-controls button.active {
          background: linear-gradient(110deg,#a9ddff,#62adff);
          color: #07172c;
          box-shadow: 0 4px 14px rgba(83,166,255,.2);
        }

        .chart-summary {
          display: flex;
          align-items: center;
          gap: 26px;
          flex-wrap: wrap;
          margin-bottom: 19px;
        }

        .chart-summary-main strong {
          display: block;
          margin-top: 5px;
          color: #f4f8ff;
          font-size: 30px;
          font-weight: 900;
        }

        .chart-summary-main span {
          color: #8fa6c2;
          font-size: 11px;
        }

        .chart-summary-side {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }

        .chart-summary-side span {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #a6bad3;
          font-size: 11px;
        }

        .chart-dot {
          width: 8px;
          height: 8px;
          display: inline-block;
          border-radius: 50%;
        }

        .chart-dot.income {
          background: #68b9ff;
          box-shadow: 0 0 9px rgba(104,185,255,.6);
        }

        .chart-dot.tips {
          background: #65dfcf;
          box-shadow: 0 0 9px rgba(101,223,207,.5);
        }

        .earnings-chart {
          position: relative;
          height: 265px;
          margin-top: 10px;
          padding: 12px 0 28px;
        }

        .chart-grid {
          position: absolute;
          inset: 15px 0 34px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          pointer-events: none;
        }

        .chart-grid-line {
          width: 100%;
          height: 1px;
          border-top: 1px dashed rgba(136,170,211,.13);
        }

        .earnings-chart-svg {
          position: relative;
          z-index: 1;
          width: 100%;
          height: 100%;
          overflow: visible;
        }

        .chart-axis-labels {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          display: flex;
          justify-content: space-between;
          gap: 4px;
        }

        .chart-axis-labels span {
          flex: 1;
          text-align: center;
          color: #748ca9;
          font-size: 10px;
          overflow: hidden;
        }

        .chart-legend {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          margin-top: 16px;
        }

        .chart-legend span {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #9eb2cc;
          font-size: 11px;
        }

        .chart-empty {
          height: 210px;
          display: grid;
          place-items: center;
          text-align: center;
          color: #829bb9;
          font-size: 13px;
        }

        /* ANALYTICS GRID */

        .earnings-analytics-grid {
          display: grid;
          grid-template-columns: minmax(0,1.1fr) minmax(0,.9fr);
          gap: 20px;
          margin-bottom: 23px;
        }

        .earnings-analytics-grid .earnings-panel {
          margin-bottom: 0;
        }

        /* BREAKDOWN */

        .breakdown-total {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 23px;
          padding: 17px;
          border: 1px solid rgba(109,177,246,.16);
          border-radius: 15px;
          background: rgba(52,102,159,.13);
        }

        .breakdown-total span {
          color: #9db2cc;
          font-size: 12px;
        }

        .breakdown-total strong {
          color: #f4f8ff;
          font-size: 25px;
          font-weight: 850;
        }

        .breakdown-item {
          margin-bottom: 21px;
        }

        .breakdown-item:last-child {
          margin-bottom: 0;
        }

        .breakdown-item-top {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 10px;
          color: #b6c8df;
          font-size: 12px;
        }

        .breakdown-item-top strong {
          color: #eff6ff;
          font-size: 13px;
        }

        .breakdown-track {
          height: 10px;
          overflow: hidden;
          border-radius: 20px;
          background: rgba(112,145,184,.13);
        }

        .breakdown-fill {
          height: 100%;
          border-radius: inherit;
          transition: width .8s ease;
        }

        .breakdown-fill.service {
          background: linear-gradient(90deg,#367de1,#71c3ff);
          box-shadow: 0 0 13px rgba(83,168,255,.23);
        }

        .breakdown-fill.tips {
          background: linear-gradient(90deg,#22a994,#70e4d2);
          box-shadow: 0 0 13px rgba(82,221,195,.2);
        }

        .breakdown-percent {
          margin-top: 7px;
          color: #718ba9;
          font-size: 10px;
        }

        /* TOP SERVICES */

        .top-service-list {
          display: grid;
          gap: 17px;
        }

        .top-service-row {
          display: grid;
          grid-template-columns: 36px minmax(0,1fr) auto;
          align-items: center;
          gap: 12px;
        }

        .top-service-rank {
          width: 34px;
          height: 34px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(115,180,247,.15);
          border-radius: 10px;
          background: rgba(70,135,213,.13);
          color: #a8d6ff;
          font-size: 12px;
          font-weight: 850;
        }

        .top-service-main {
          min-width: 0;
        }

        .top-service-main strong {
          display: block;
          margin-bottom: 8px;
          color: #e5effd;
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .top-service-track {
          height: 6px;
          overflow: hidden;
          border-radius: 20px;
          background: rgba(117,151,190,.12);
        }

        .top-service-fill {
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg,#477fe8,#69c5ff);
        }

        .top-service-value {
          text-align: right;
        }

        .top-service-value strong {
          display: block;
          color: #edf6ff;
          font-size: 12px;
        }

        .top-service-value small {
          color: #7891af;
          font-size: 10px;
        }

        /* PAYMENT HISTORY */

        .earnings-history {
          margin-top: 23px;
        }

        .earnings-search {
          display: flex;
          align-items: center;
          gap: 11px;
          width: 100%;
          min-height: 48px;
          padding: 0 15px;
          margin-bottom: 16px;
          border: 1px solid rgba(135,177,224,.16);
          border-radius: 12px;
          background: rgba(5,17,33,.43);
          color: #7e9dbc;
        }

        .earnings-search:focus-within {
          border-color: rgba(101,182,255,.55);
          box-shadow: 0 0 0 3px rgba(89,162,237,.08);
        }

        .earnings-search input {
          width: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          color: #e9f4ff;
          font-size: 12px;
        }

        .earnings-search input::placeholder {
          color: #6f86a2;
        }

        .earnings-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 20px;
        }

        .earnings-filters button {
          padding: 9px 15px;
          border: 1px solid rgba(128,167,211,.14);
          border-radius: 10px;
          background: rgba(19,37,61,.72);
          color: #9db1ca;
          font-size: 11px;
          font-weight: 750;
          cursor: pointer;
          transition: .2s ease;
        }

        .earnings-filters button.active {
          border-color: rgba(110,187,255,.35);
          background: rgba(64,135,204,.22);
          color: #bfe3ff;
        }

        .earning-item {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 17px;
          margin-bottom: 11px;
          border: 1px solid rgba(132,173,221,.12);
          border-radius: 15px;
          background: rgba(24,43,69,.57);
          transition: .2s ease;
        }

        .earning-item:hover {
          border-color: rgba(101,181,255,.32);
          background: rgba(31,56,88,.7);
          transform: translateX(3px);
        }

        .earning-item-icon {
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(76,213,176,.2);
          border-radius: 13px;
          background: rgba(42,174,137,.12);
          color: #62dfbd;
        }

        .earning-item-details {
          flex: 1;
          min-width: 0;
        }

        .earning-item-details h3 {
          margin: 0 0 5px;
          color: #eaf3ff;
          font-size: 13px;
          font-weight: 800;
        }

        .earning-item-details p {
          margin: 0 0 7px;
          color: #829ab7;
          font-size: 10px;
        }

        .earning-item-details small {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          margin-right: 12px;
          color: #91a8c2;
          font-size: 10px;
        }

        .earning-item-details .earning-tip {
          color: #70dfc6;
        }

        .earning-amount {
          flex-shrink: 0;
          text-align: right;
        }

        .earning-amount strong {
          display: block;
          margin-bottom: 6px;
          color: #f3f8ff;
          font-size: 17px;
          font-weight: 850;
        }

        .earning-amount span {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          color: #65dcb9;
          font-size: 10px;
          font-weight: 750;
        }

        .earning-amount small {
          display: block;
          margin-top: 6px;
          color: #7d94af;
          font-size: 10px;
        }

        /* EMPTY STATES */

        .earnings-empty {
          min-height: 200px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 11px;
          padding: 28px;
          border: 1px dashed rgba(124,169,219,.2);
          border-radius: 16px;
          background: rgba(8,21,39,.34);
          text-align: center;
        }

        .earnings-empty-icon {
          width: 53px;
          height: 53px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(107,184,255,.2);
          border-radius: 17px;
          background: rgba(72,138,215,.14);
          color: #8ccaff;
        }

        .earnings-empty h3 {
          margin: 0;
          color: #eaf4ff;
          font-size: 15px;
        }

        .earnings-empty p {
          max-width: 380px;
          margin: 0;
          color: #8299b5;
          font-size: 12px;
          line-height: 1.7;
        }

        .payment-note {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 15px 17px;
          margin-top: 21px;
          border: 1px solid rgba(128,169,214,.12);
          border-radius: 13px;
          background: rgba(19,36,59,.54);
          color: #91a7c1;
          font-size: 11px;
          line-height: 1.7;
        }

        .payment-note svg {
          flex-shrink: 0;
          margin-top: 1px;
          color: #83c6ff;
        }

        /* RESPONSIVE */

        @media (max-width: 1000px) {
          .earnings-stats {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }

          .earnings-analytics-grid {
            grid-template-columns: 1fr;
          }

          .earnings-hero {
            grid-template-columns: minmax(0,1fr) 300px;
            gap: 20px;
            padding: 22px;
          }

          .earnings-hero-video {
            height: 200px;
          }
        }

        @media (max-width: 650px) {
          .worker-earnings-page {
            padding: 20px 15px 45px;
          }

          .earnings-topbar {
            align-items: stretch;
            flex-direction: column;
            gap: 13px;
          }

          .earnings-topbar button {
            width: 100%;
          }

          .earnings-hero {
            grid-template-columns: 1fr;
            gap: 18px;
            padding: 20px;
          }

          .earnings-hero-content {
            padding: 10px 2px;
          }

          .earnings-hero-content h2 {
            font-size: 45px;
          }

          .earnings-hero-video {
            width: 100%;
            height: 190px;
          }

          .earnings-stats {
            gap: 10px;
          }

          .earnings-stat-card {
            padding: 15px;
          }

          .earnings-stat-card strong {
            font-size: 20px;
          }

          .earnings-panel {
            padding: 18px 15px;
          }

          .earnings-panel-heading {
            flex-direction: column;
          }

          .chart-controls {
            width: 100%;
          }

          .chart-controls button {
            flex: 1;
            padding: 9px 7px;
          }

          .chart-summary {
            gap: 15px;
          }

          .earnings-chart {
            height: 220px;
          }

          .worker-earnings-profile-alert {
            align-items: flex-start;
            flex-wrap: wrap;
          }

          .worker-earnings-profile-alert .primary-button {
            width: 100%;
          }

          .earning-item {
            align-items: flex-start;
            gap: 10px;
            padding: 13px;
          }

          .earning-item-icon {
            width: 36px;
            height: 36px;
          }

          .earning-amount strong {
            font-size: 14px;
          }

          .earning-item-details small {
            margin-bottom: 5px;
          }
        }

        @media (max-width: 390px) {
          .earnings-stats {
            grid-template-columns: 1fr;
          }

          .earnings-hero-content h2 {
            font-size: 38px;
          }

          .earning-item {
            flex-wrap: wrap;
          }

          .earning-amount {
            width: 100%;
            padding-left: 46px;
            text-align: left;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .worker-earnings-page *,
          .worker-earnings-page *::before,
          .worker-earnings-page *::after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      <div className="earnings-container">

        {/* TOP NAVIGATION */}
        <div className="earnings-topbar">
          <motion.button
            type="button"
            className="back-button"
            onClick={() => navigate("/worker")}
            whileHover={{ x: -4 }}
            whileTap={{ scale: 0.96 }}
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </motion.button>

          <button
            type="button"
            className="earnings-export-button"
            onClick={downloadReport}
            disabled={!hasWorkerProfile || completedJobs.length === 0}
            style={{
              opacity:
                !hasWorkerProfile || completedJobs.length === 0
                  ? 0.45
                  : 1,
              cursor:
                !hasWorkerProfile || completedJobs.length === 0
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            <Download size={16} />
            Export Earnings Report
          </button>
        </div>

        {/* HEADER */}
        <motion.header
          className="earnings-heading"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="eyebrow">
            <Sparkles size={14} />
            HOMEGENIX FINANCIAL INTELLIGENCE
          </span>

          <h1>My Earnings</h1>

          <p>
            Welcome back, {workerName}. Your financial performance,
            service income and professional growth — all in one place.
          </p>
        </motion.header>

        {/* PROFILE ALERT */}
        {!hasWorkerProfile && (
          <motion.div
            className="worker-earnings-profile-alert"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <UserRound size={28} />

            <div>
              <h3>Complete your worker profile</h3>
              <p>
                Your earnings dashboard will become available once
                your professional profile is completed.
              </p>
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={() => navigate("/worker/profile")}
            >
              Complete Profile
              <ArrowRight size={17} />
            </button>
          </motion.div>
        )}

        {/* EARNINGS HERO */}
        <motion.section
          className="earnings-hero"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          {/* LEFT SIDE - EARNINGS INFORMATION */}
          <div className="earnings-hero-content">
            <span className="earnings-hero-label">
              <Wallet size={18} />
              TOTAL COMPLETED EARNINGS
            </span>

            <motion.h2
              key={totalEarnings}
              initial={{ opacity: 0.5, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {formatCurrency(totalEarnings)}
            </motion.h2>

            <p>
              Your combined income from completed service bookings
              and customer tips.
            </p>

            <div className="earnings-hero-footer">
              <span>
                <CheckCircle size={15} />
                {completedJobs.length} completed jobs
              </span>

              <span>
                <Gift size={15} />
                {formatCurrency(totalTips)} customer tips
              </span>
            </div>
          </div>

          {/* RIGHT SIDE - SMALL VIDEO BOX */}
          <div className="earnings-hero-video">
            <video
              src="/videos/earning.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
            />
          </div>
        </motion.section>

        {/* STAT CARDS */}
        <section className="earnings-stats">
          {[
            {
              title: "Today's Earnings",
              value: dailyEarnings,
              note: `${dailyJobs.length} jobs completed today`,
              icon: CalendarDays,
            },
            {
              title: "Last 7 Days",
              value: weeklyEarnings,
              note: "Rolling 7-day income",
              icon: TrendingUp,
            },
            {
              title: "This Month",
              value: monthlyEarnings,
              note: "Current calendar month",
              icon: Activity,
            },
            {
              title: "Average Per Job",
              value: averageEarning,
              note: "Average completed booking",
              icon: BriefcaseBusiness,
            },
          ].map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.title}
                className="earnings-stat-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * index }}
                whileHover={{ y: -5 }}
              >
                <div className="earnings-stat-icon">
                  <Icon size={21} />
                </div>

                <span>{item.title}</span>
                <strong>{formatCurrency(item.value)}</strong>
                <small>{item.note}</small>
              </motion.div>
            );
          })}
        </section>

        {/* PERFORMANCE CHART */}
        <section className="earnings-panel earnings-chart-panel">
          <div className="earnings-panel-heading">
            <div>
              <span className="earnings-panel-kicker">
                <ChartNoAxesCombined size={14} />
                PERFORMANCE ANALYTICS
              </span>

              <h2>Earnings Performance</h2>

              <p>
                Explore how your completed booking income changes over time.
              </p>
            </div>

            <div className="chart-controls">
              {["7d", "30d", "12m"].map((range) => (
                <button
                  type="button"
                  key={range}
                  className={activeRange === range ? "active" : ""}
                  onClick={() => setActiveRange(range)}
                >
                  {range === "7d"
                    ? "7 Days"
                    : range === "30d"
                      ? "30 Days"
                      : "12 Months"}
                </button>
              ))}
            </div>
          </div>

          <div className="chart-summary">
            <div className="chart-summary-main">
              <span>{rangeLabels[activeRange]} earnings</span>
              <strong>{formatCurrency(chartTotal)}</strong>
            </div>

            <div className="chart-summary-side">
              <span>
                <span className="chart-dot income" />
                {formatCurrency(
                  chartData.reduce(
                    (sum, item) => sum + item.service,
                    0
                  )
                )}{" "}
                Services
              </span>

              <span>
                <span className="chart-dot tips" />
                {formatCurrency(
                  chartData.reduce(
                    (sum, item) => sum + item.tips,
                    0
                  )
                )}{" "}
                Tips
              </span>

              <span>
                <BriefcaseBusiness size={13} />
                {chartJobs} Jobs
              </span>
            </div>
          </div>

          {completedJobs.length === 0 ? (
            <div className="chart-empty">
              Your earnings graph will appear after your first completed job.
            </div>
          ) : (
            <>
              <div className="earnings-chart">
                <div className="chart-grid">
                  <div className="chart-grid-line" />
                  <div className="chart-grid-line" />
                  <div className="chart-grid-line" />
                  <div className="chart-grid-line" />
                </div>

                <svg
                  className="earnings-chart-svg"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient
                      id="earningsAreaGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#65b6ff"
                        stopOpacity="0.34"
                      />
                      <stop
                        offset="100%"
                        stopColor="#65b6ff"
                        stopOpacity="0"
                      />
                    </linearGradient>

                    <linearGradient
                      id="earningsLineGradient"
                      x1="0"
                      y1="0"
                      x2="1"
                      y2="0"
                    >
                      <stop offset="0%" stopColor="#4b91ef" />
                      <stop offset="100%" stopColor="#69e0e1" />
                    </linearGradient>
                  </defs>

                  <path
                    d={areaPath}
                    fill="url(#earningsAreaGradient)"
                  />

                  <path
                    d={linePath}
                    fill="none"
                    stroke="url(#earningsLineGradient)"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {chartPoints.map((point, index) => (
                    <circle
                      key={index}
                      cx={point.x}
                      cy={point.y}
                      r="1.3"
                      fill="#91d4ff"
                      stroke="#153a63"
                      strokeWidth="0.7"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </svg>

                <div className="chart-axis-labels">
                  {chartData.map((item, index) => {
                    const shouldShow =
                      activeRange === "7d" ||
                      activeRange === "12m" ||
                      index % 5 === 0 ||
                      index === chartData.length - 1;

                    return (
                      <span key={item.key}>
                        {shouldShow ? item.label : ""}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="chart-legend">
                <span>
                  <span className="chart-dot income" />
                  Earnings trend
                </span>

                <span>
                  <span className="chart-dot tips" />
                  Customer tips included
                </span>
              </div>
            </>
          )}
        </section>

        {/* ANALYTICS GRID */}
        <div className="earnings-analytics-grid">

          {/* EARNINGS BREAKDOWN */}
          <section className="earnings-panel">
            <div className="earnings-panel-heading">
              <div>
                <span className="earnings-panel-kicker">
                  <Wallet size={14} />
                  INCOME COMPOSITION
                </span>

                <h2>Earnings Breakdown</h2>
                <p>Understand where your income comes from.</p>
              </div>
            </div>

            <div className="breakdown-total">
              <span>Total earnings</span>
              <strong>{formatCurrency(totalEarnings)}</strong>
            </div>

            {[
              {
                label: "Service Amount",
                amount: serviceIncome,
                percent:
                  totalEarnings > 0
                    ? (serviceIncome / totalEarnings) * 100
                    : 0,
                type: "service",
              },
              {
                label: "Customer Tips",
                amount: totalTips,
                percent:
                  totalEarnings > 0
                    ? (totalTips / totalEarnings) * 100
                    : 0,
                type: "tips",
              },
            ].map((item) => (
              <div className="breakdown-item" key={item.type}>
                <div className="breakdown-item-top">
                  <span>{item.label}</span>
                  <strong>{formatCurrency(item.amount)}</strong>
                </div>

                <div className="breakdown-track">
                  <motion.div
                    className={`breakdown-fill ${item.type}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${item.percent}%` }}
                    transition={{ duration: 0.9 }}
                  />
                </div>

                <div className="breakdown-percent">
                  {item.percent.toFixed(1)}% of your total income
                </div>
              </div>
            ))}
          </section>

          {/* TOP SERVICES */}
          <section className="earnings-panel">
            <div className="earnings-panel-heading">
              <div>
                <span className="earnings-panel-kicker">
                  <Award size={14} />
                  SERVICE PERFORMANCE
                </span>

                <h2>Top Earning Services</h2>
                <p>Your highest earning completed service categories.</p>
              </div>
            </div>

            {topServices.length === 0 ? (
              <div className="earnings-empty">
                <div className="earnings-empty-icon">
                  <Target size={24} />
                </div>

                <h3>No service data yet</h3>

                <p>
                  Your top-performing services will appear after
                  completed bookings.
                </p>
              </div>
            ) : (
              <div className="top-service-list">
                {topServices.map((service, index) => (
                  <div className="top-service-row" key={service.name}>
                    <div className="top-service-rank">
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <div className="top-service-main">
                      <strong>{service.name}</strong>

                      <div className="top-service-track">
                        <motion.div
                          className="top-service-fill"
                          initial={{ width: 0 }}
                          animate={{
                            width: `${(service.amount / topServiceAmount) * 100}%`,
                          }}
                          transition={{ duration: 0.8 }}
                        />
                      </div>
                    </div>

                    <div className="top-service-value">
                      <strong>{formatCurrency(service.amount)}</strong>
                      <small>{service.jobs} jobs</small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* PAYMENT HISTORY */}
        <section className="earnings-panel earnings-history">
          <div className="earnings-panel-heading">
            <div>
              <span className="earnings-panel-kicker">
                <FileSpreadsheet size={14} />
                TRANSACTION ACTIVITY
              </span>

              <h2>Completed Job Payments</h2>

              <p>
                Your completed bookings, service payments and customer tips.
              </p>
            </div>

            <span className="earnings-panel-kicker">
              <CheckCircle size={14} />
              {completedJobs.length} COMPLETED
            </span>
          </div>

          <div className="earnings-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search service or booking ID..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="earnings-filters">
            {[
              { value: "all", label: "All Payments" },
              { value: "today", label: "Today" },
              { value: "week", label: "Last 7 Days" },
            ].map((filter) => (
              <button
                type="button"
                key={filter.value}
                className={activeFilter === filter.value ? "active" : ""}
                onClick={() => setActiveFilter(filter.value)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {!hasWorkerProfile ? (
            <div className="earnings-empty">
              <div className="earnings-empty-icon">
                <UserRound size={25} />
              </div>

              <h3>Profile setup required</h3>
              <p>Complete your worker profile to view your earnings.</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="earnings-empty">
              <div className="earnings-empty-icon">
                <Wallet size={25} />
              </div>

              <h3>
                {completedJobs.length === 0
                  ? "Your earnings journey starts here"
                  : "No matching payments"}
              </h3>

              <p>
                {completedJobs.length === 0
                  ? "Once you complete your first customer booking, your earnings and payment details will appear here."
                  : "Try changing your search term or payment date filter."}
              </p>
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {filteredJobs.map((booking, index) => {
                const amount = Number(booking.amount || 0);
                const tip = Number(booking.tip || 0);
                const total = amount + tip;

                return (
                  <motion.div
                    className="earning-item"
                    key={booking.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{
                      delay: Math.min(index * 0.035, 0.3),
                    }}
                    layout
                  >
                    <div className="earning-item-icon">
                      <CheckCircle size={21} />
                    </div>

                    <div className="earning-item-details">
                      <h3>{booking.service || "Service Booking"}</h3>

                      <p>Booking ID: {booking.id}</p>

                      <small>
                        <CalendarDays size={13} />
                        {formatDate(booking)}
                      </small>

                      {tip > 0 && (
                        <small className="earning-tip">
                          <Gift size={13} />
                          Tip: {formatCurrency(tip)}
                        </small>
                      )}
                    </div>

                    <div className="earning-amount">
                      <strong>{formatCurrency(total)}</strong>

                      <span>
                        <CheckCircle size={13} />
                        Completed
                      </span>

                      <small>
                        Service: {formatCurrency(amount)}
                      </small>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </section>

        {/* PAYMENT INFORMATION */}
        <div className="payment-note">
          <IndianRupee size={17} />

          <span>
            These are demonstration earnings calculated from completed
            bookings, including customer tips. Actual payment receipt
            must be confirmed separately.
          </span>
        </div>

      </div>
    </div>
  );
}
