import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Building2,
  Lightbulb,
  MapPinned,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  getInsight,
  getMetricValue,
  getStatusLabel,
} from "../utils/educationAnalytics";

function fmt(value, digits = 2) {
  if (!Number.isFinite(value)) return "N/A";
  return value.toFixed(digits);
}

function getStatusColor(status) {
  if (status === "aman")
    return { bg: "#22c55e", text: "#ffffff", border: "#16a34a" };
  if (status === "waspada")
    return { bg: "#eab308", text: "#ffffff", border: "#ca8a04" };
  if (status === "krisis")
    return { bg: "#ef4444", text: "#ffffff", border: "#dc2626" };
  return { bg: "#f1f5f9", text: "#475569", border: "#cbd5e1" };
}

/* ─── Status Badge ─────────────────────────────────────── */
export function StatusBadge({ status }) {
  const c = getStatusColor(status);
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "4px 12px",
        borderRadius: 999,
        backgroundColor: c.bg,
        color: c.text,
        border: `1px solid ${c.border}`,
        fontSize: 11,
        fontWeight: 700,
      }}
    >
      <svg
        width="11"
        height="11"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
        <path d="m9 12 2 2 4-4" />
      </svg>
      {getStatusLabel(status)}
    </div>
  );
}

/* ─── Analytics Card (each of the 4) ─────────────────── */
function AnalyticsCard({
  label,
  value,
  unit,
  subtext,
  iconBg,
  iconColor,
  icon: Icon,
}) {
  return (
    <div
      style={{
        borderRadius: 16,
        border: "1px solid #e2e8f0",
        backgroundColor: "#f8fafc",
        padding: "14px 14px 12px",
        display: "flex",
        flexDirection: "column",
        gap: 6,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div
          style={{
            padding: 6,
            borderRadius: 8,
            backgroundColor: iconBg,
            flexShrink: 0,
          }}
        >
          <Icon size={14} color={iconColor} strokeWidth={2.5} />
        </div>
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: "#334155",
            lineHeight: 1.2,
          }}
        >
          {label}
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
        <span
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: "#0f172a",
            lineHeight: 1,
          }}
        >
          {value}
        </span>
        {unit && (
          <span style={{ fontSize: 12, fontWeight: 600, color: "#94a3b8" }}>
            {unit}
          </span>
        )}
      </div>
      {subtext && (
        <p style={{ margin: 0, fontSize: 11, color: "#64748b" }}>{subtext}</p>
      )}
    </div>
  );
}

/* ─── Floating Static Panel (left side, on click) ─────── */
export function FloatingStaticsPanel({ row, provinceAvgRatio, onClose }) {
  if (!row) return null;

  const insight = getInsight(row, provinceAvgRatio);
  const indeks = Number.isFinite(row?.equity_index) ? row.equity_index : 0;
  const rasio = Number.isFinite(row?.schoolRatios?.total)
    ? row.schoolRatios.total
    : 0;
  const aps = Number.isFinite(row?.apsAverage) ? row.apsAverage : 0;
  const total = Number.isFinite(row?.totalSchools) ? row.totalSchools : 0;
  const totalChildren =
    (Number(row?.penduduk_tk) || 0) +
    (Number(row?.penduduk_sd) || 0) +
    (Number(row?.penduduk_smp) || 0) +
    (Number(row?.penduduk_sma) || 0);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 10 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      style={{ width: 400, pointerEvents: "auto" }}
    >
      <div
        style={{
          borderRadius: 24,
          overflow: "hidden",
          backgroundColor: "#ffffff",
          boxShadow: "0 20px 48px -12px rgba(15,23,42,0.18)",
          border: "1px solid #e2e8f0",
        }}
      >
        {/* ── HEADER ── */}
        <div
          style={{
            background:
              "linear-gradient(135deg, #3B82F6 0%, #38BDF8 50%, #2DD4BF 100%)",
            padding: "20px 20px 24px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  backgroundColor: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 10px rgba(0,0,0,0.12)",
                }}
              >
                <Building2 size={22} color="#3B82F6" strokeWidth={2} />
              </div>
              <div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 10,
                    fontWeight: 700,
                    color: "rgba(255,255,255,0.85)",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  Wilayah Terpilih
                </p>
                <h2
                  style={{
                    margin: "3px 0 0",
                    fontSize: 22,
                    fontWeight: 800,
                    color: "#ffffff",
                    lineHeight: 1.1,
                  }}
                >
                  {row.kabupaten || "—"}
                </h2>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <StatusBadge status={row.status} />
              {typeof onClose === "function" ? (
                <button
                  type="button"
                  aria-label="Tutup informasi"
                  onClick={onClose}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 999,
                    border: "1px solid rgba(255,255,255,0.5)",
                    background: "rgba(15,23,42,0.28)",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  <X size={14} />
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* ── BODY ── */}
        <div style={{ padding: "16px 16px 0", backgroundColor: "#ffffff" }}>
          {/* 3×2 Grid */}
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}
          >
            <AnalyticsCard
              label="Indeks Pemerataan"
              value={fmt(indeks, 1)}
              unit="/100"
              subtext={`Skor pemerataan ${fmt(indeks, 0)}%`}
              iconBg="#dbeafe"
              iconColor="#2563eb"
              icon={Activity}
            />
            <AnalyticsCard
              label="Rasio Sekolah"
              value={fmt(rasio, 2)}
              unit="/1K"
              subtext="Sekolah per 1.000 anak"
              iconBg="#e0e7ff"
              iconColor="#4f46e5"
              icon={Users}
            />
            <AnalyticsCard
              label="APS (Rata-rata)"
              value={fmt(aps, 1)}
              unit="%"
              subtext="Angka Partisipasi Sekolah"
              iconBg="#d1fae5"
              iconColor="#059669"
              icon={Sparkles}
            />
            <AnalyticsCard
              label="Total Sekolah"
              value={Math.round(total)}
              subtext="Jumlah satuan pendidikan"
              iconBg="#fef3c7"
              iconColor="#d97706"
              icon={Building2}
            />
            <AnalyticsCard
              label="Anak Usia Sekolah"
              value={Math.round(totalChildren).toLocaleString("id-ID")}
              subtext="TK + SD + SMP + SMA"
              iconBg="#fce7f3"
              iconColor="#be185d"
              icon={Users}
            />
          </div>

          {/* Progress bar */}
          <div style={{ marginTop: 14 }}>
            <div
              style={{
                height: 6,
                borderRadius: 999,
                backgroundColor: "#e2e8f0",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  borderRadius: 999,
                  background: "linear-gradient(to right, #3B82F6, #2DD4BF)",
                  width: `${Math.min(100, Math.max(0, indeks))}%`,
                  transition: "width 0.5s ease",
                }}
              />
            </div>
          </div>

          {/* Insight */}
          <div
            style={{
              margin: "12px 0 16px",
              borderRadius: 14,
              backgroundColor: "#eff6ff",
              padding: "12px 14px",
              display: "flex",
              gap: 12,
              alignItems: "flex-start",
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                flexShrink: 0,
                borderRadius: 10,
                backgroundColor: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
              }}
            >
              <Lightbulb size={18} color="#2563eb" strokeWidth={2} />
            </div>
            <div>
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#1e3a5f",
                }}
              >
                Insight Analisis
              </p>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: 11,
                  lineHeight: 1.65,
                  color: "#475569",
                }}
              >
                {insight}
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Dynamic Hover Popup (follows mouse / fixed to centroid) ── */
export function DynamicHoverPopup({ open, row, position, metric, isFixed }) {
  if (!open || !row || !position) return null;

  const dynamicValue = metric ? getMetricValue(row, metric.key) : null;
  const showDecimal =
    metric?.key === "equity_index" || metric?.key === "sekolah_per_1000_total";
  const c = getStatusColor(row.status);

  return (
    <AnimatePresence>
      <motion.div
        className={`absolute z-[1350] ${isFixed ? "pointer-events-auto" : "pointer-events-none"}`}
        style={{ left: position.x, top: position.y }}
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: isFixed ? -14 : -18 }}
        exit={{ opacity: 0, scale: 0.94, y: 4 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        <div
          style={{
            position: "relative",
            width: 260,
            transform: "translateX(-50%) translateY(-100%)",
            borderRadius: 16,
            overflow: "hidden",
            boxShadow: "0 16px 32px -8px rgba(0,0,0,0.35)",
            backgroundColor: "#1e293b",
          }}
        >
          {/* Header */}
          <div
            style={{
              background: "linear-gradient(to right, #2563EB, #14B8A6)",
              padding: "10px 14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <MapPinned size={13} color="#ffffff" strokeWidth={2.5} />
              <span style={{ fontSize: 13, fontWeight: 700, color: "#ffffff" }}>
                {row.kabupaten}
              </span>
            </div>
            <div
              style={{
                padding: "2px 8px",
                borderRadius: 999,
                backgroundColor: c.bg,
                color: c.text,
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {getStatusLabel(row.status)}
            </div>
          </div>

          {/* Body */}
          <div style={{ padding: "12px 14px 14px" }}>
            <p
              style={{
                margin: 0,
                fontSize: 11,
                fontWeight: 600,
                color: "#94a3b8",
              }}
            >
              {metric?.label || "Indeks Pemerataan"}
            </p>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: 4,
                marginTop: 4,
              }}
            >
              <strong
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: "#ffffff",
                  lineHeight: 1,
                }}
              >
                {fmt(dynamicValue, showDecimal ? 1 : 0)}
              </strong>
              <span style={{ fontSize: 12, fontWeight: 600, color: "#94a3b8" }}>
                {metric?.unit || ""}
              </span>
            </div>
            <div style={{ marginTop: 10 }}>
              <p style={{ margin: "0 0 5px", fontSize: 10, color: "#94a3b8" }}>
                Skor pemerataan: {fmt(dynamicValue, 0)}%
              </p>
              <div
                style={{
                  height: 5,
                  borderRadius: 999,
                  backgroundColor: "#334155",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    borderRadius: 999,
                    background: "linear-gradient(to right, #60a5fa, #34d399)",
                    width: `${Math.min(100, Math.max(0, Number.isFinite(dynamicValue) ? dynamicValue : 0))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default FloatingStaticsPanel;
