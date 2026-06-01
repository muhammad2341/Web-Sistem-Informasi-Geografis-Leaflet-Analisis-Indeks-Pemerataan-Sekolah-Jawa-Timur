import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  LayoutDashboard,
  MapPinned,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCcw,
  ShieldAlert,
  Sparkles,
  School,
  Search,
  Target,
  TrendingUp,
  Users,
  Calendar,
} from "lucide-react";
import MapView from "./components/MapView";
import DataDashboard from "./components/DataDashboard";
import FormulaPage from "./components/FormulaPage";
import { FloatingStaticsPanel } from "./components/FloatingInfoPanels";
import {
  HeaderBadge,
  InfoCard,
  SidebarSection,
  StatCard,
  StatusBadge,
  WidgetIcons,
} from "./components/DashboardWidgets";
import {
  buildAnalytics,
  classifyStatus,
  computeRowMetrics,
  createMetricCatalog,
  formatNumber,
  getGapAgainstAverage,
  getInsight,
  getMetricValue,
  getStatusLabel,
  normalizeName,
  stripKind,
} from "./utils/educationAnalytics";
import { supabase } from "./utils/supabase";

const FIELD_OPTIONS = {
  school_count: {
    label: "Jumlah Sekolah",
    metricKey: "total_sekolah",
    unit: "unit",
  },
  school_ratio: {
    label: "Rasio Ketersediaan Sekolah per Penduduk Usia Sekolah",
    metricKey: "sekolah_per_1000_total",
    unit: "/1000 anak",
  },
  aps: { label: "APS", metricKey: "aps_average", unit: "%" },
};

function formatCompact(value, digits = 2) {
  if (!Number.isFinite(value)) return "N/A";
  if (Math.abs(value) >= 1000) return Math.round(value).toLocaleString("id-ID");
  return value.toFixed(digits);
}

function buildStatusBands(rows, metricKey) {
  const finiteRows = rows
    .map((row) => ({
      row,
      id: row.kabupaten_key || normalizeName(row.kabupaten) || String(row.id),
      value: getMetricValue(row, metricKey),
    }))
    .filter((entry) => Number.isFinite(entry.value));

  const sorted = [...finiteRows].sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return String(a.id).localeCompare(String(b.id));
  });

  const statusById = new Map();
  const amanCutoff = Math.max(1, Math.ceil(sorted.length / 3));
  const waspadaCutoff = Math.max(
    amanCutoff,
    Math.ceil((sorted.length * 2) / 3),
  );

  sorted.forEach((entry, index) => {
    const status =
      index < amanCutoff
        ? "aman"
        : index < waspadaCutoff
          ? "waspada"
          : "krisis";
    statusById.set(entry.id, status);
  });

  return statusById;
}

function buildDisplayMetricIndex(rows, metricKey) {
  const byId = {};
  const byBare = {};
  const statusById = buildStatusBands(rows, metricKey);

  rows.forEach((row) => {
    const id =
      row.kabupaten_key || normalizeName(row.kabupaten) || String(row.id);
    const value = getMetricValue(row, metricKey);
    const item = {
      value,
      status: statusById.get(id) || "unknown",
      source_status: row.source_status || row.status || "unknown",
      row,
      id,
      name: row.kabupaten || String(row.id),
    };

    byId[id] = item;
    const bare = stripKind(String(id));
    if (!byBare[bare]) byBare[bare] = {};
    if (String(id).startsWith("kota ")) byBare[bare].kota = item;
    if (String(id).startsWith("kabupaten ")) byBare[bare].kabupaten = item;

    // Untuk merged rows: daftarkan juga alias kota & kabupaten
    // sehingga kedua polygon di peta akan menunjuk ke data yang sama
    if (row._merged && row._bare) {
      byId[`kota ${row._bare}`] = item;
      byId[`kabupaten ${row._bare}`] = item;
      byId[row._bare] = item;
      byBare[row._bare] = { kota: item, kabupaten: item };
    }
  });

  return { byId, byBare };
}

function enrichRowsWithDisplayStatus(rows, displayIndex) {
  return rows.map((row) => {
    const displayStatus =
      displayIndex.byId[row.kabupaten_key]?.status || row.status || "unknown";
    return {
      ...row,
      display_status: displayStatus,
      status: displayStatus,
    };
  });
}

function LoadingSkeleton() {
  return (
    <div className="skeleton-grid">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="skeleton-card">
          <div className="skeleton-line short" />
          <div className="skeleton-line" />
          <div className="skeleton-line medium" />
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState([]);
  const [active, setActive] = useState(null);
  const [floatingCollapsed, setFloatingCollapsed] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [visualMode, setVisualMode] = useState("school_count");
  const [metricKey, setMetricKey] = useState("total_sekolah");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("value");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(360);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentView, setCurrentView] = useState("map");

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: result, error: fetchError } = await supabase
        .from("data_pendidikan")
        .select("*");

      if (fetchError) {
        console.error("Supabase error", fetchError);
        setError(fetchError.message || "Gagal memuat data");
        setRows([]);
      } else {
        const analytics = buildAnalytics(result || []);
        setRows(analytics.rows);
        setError(null);
      }
      setLoading(false);
    }

    load();
  }, []);

  const analytics = useMemo(() => buildAnalytics(rows), [rows]);

  const activeField = useMemo(
    () => FIELD_OPTIONS[visualMode] || FIELD_OPTIONS.school_count,
    [visualMode],
  );

  useEffect(() => {
    setMetricKey(activeField.metricKey);
  }, [activeField.metricKey]);

  const activeMetric = useMemo(
    () => ({
      key: metricKey,
      label: activeField.label,
      unit: activeField.unit,
    }),
    [activeField.label, activeField.unit, metricKey],
  );

  const displayIndex = useMemo(
    () => buildDisplayMetricIndex(rows, metricKey),
    [metricKey, rows],
  );

  const displayRows = useMemo(
    () => enrichRowsWithDisplayStatus(rows, displayIndex),
    [displayIndex, rows],
  );

  const filteredRows = useMemo(() => {
    return displayRows.filter((row) => {
      if (statusFilter !== "all" && row.display_status !== statusFilter)
        return false;
      if (searchTerm.trim()) {
        const query = searchTerm.trim().toLowerCase();
        if (
          !String(row.kabupaten || "")
            .toLowerCase()
            .includes(query)
        )
          return false;
      }
      return true;
    });
  }, [displayRows, searchTerm, statusFilter]);

  const activeRow = active
    ? displayRows.find((row) => row.kabupaten_key === active)
    : null;
  const activeDisplayItem = active ? displayIndex.byId[active] : null;
  const activeRanking = activeRow?.rank || null;
  const provinceGap = getGapAgainstAverage(activeRow, analytics.avgRatio);
  const activeInsight = getInsight(activeRow, analytics.avgRatio);

  useEffect(() => {
    setFloatingCollapsed(false);
  }, [active]);

  const sortedComparisonRows = useMemo(() => {
    const next = [...filteredRows];
    next.sort((a, b) => {
      const aMetric = getMetricValue(a, metricKey);
      const bMetric = getMetricValue(b, metricKey);
      if (sortBy === "alphabet")
        return String(a.kabupaten || "").localeCompare(
          String(b.kabupaten || ""),
        );
      // Default to sorting by the active metric value (highest first)
      return bMetric - aMetric;
    });
    return next;
  }, [filteredRows, metricKey, sortBy]);

  // Bagian ranking dihapus sesuai permintaan

  const summaryCards = [
    {
      label: "Total sekolah Jatim",
      value: analytics.totalSchools.toLocaleString("id-ID"),
      note: "Akumulasi seluruh jenjang pendidikan",
      icon: WidgetIcons.School,
      tone: "accent",
    },
    {
      label: "Rata-rata APS",
      value: formatCompact(analytics.avgAps, 1),
      note: "Rata-rata APS SD/SMP/SMA",
      icon: WidgetIcons.TrendingUp,
      tone: "success",
    },
    {
      label: "Rasio rata-rata sekolah",
      value: formatCompact(analytics.avgRatio, 2),
      note: "/1000 anak usia sekolah",
      icon: WidgetIcons.BarChart3,
      tone: "warning",
    },
  ];

  const legendItems = [
    { label: "Aman", tone: "aman", hint: "wilayah hijau" },
    { label: "Waspada", tone: "waspada", hint: "wilayah kuning" },
    { label: "Krisis", tone: "krisis", hint: "wilayah merah" },
  ];

  return (
    <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <aside
        className="sidebar"
        style={{
          width: sidebarCollapsed ? 0 : sidebarWidth,
          padding: sidebarCollapsed ? 0 : undefined,
          borderRight: sidebarCollapsed ? "none" : undefined,
        }}
      >
        <div className="sidebar-topbar">
          <HeaderBadge />
          <button
            type="button"
            className="sidebar-toggle"
            onClick={() => setSidebarCollapsed((value) => !value)}
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>
        </div>

        <div className="sidebar-brand">
          <div className="brand-icon">
            <GraduationCap size={22} />
          </div>
          <div>
            <h3>EduGap Jatim</h3>
            <p>Analisis Pemerataan Pendidikan Jawa Timur</p>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <div className="error-card">
            <strong>Gagal memuat data</strong>
            <p>{error}</p>
          </div>
        ) : (
          <>
            <section className="summary-grid">
              {summaryCards.map((card) => (
                <StatCard key={card.label} {...card} />
              ))}
            </section>

            <SidebarSection
              title="Filter Panel"
              subtitle="Atur field peta, status wilayah, dan pencarian"
              action={
                <RefreshCcw
                  size={14}
                  className="section-action"
                  onClick={() => {
                    setVisualMode("school_count");
                    setStatusFilter("all");
                    setSearchTerm("");
                  }}
                />
              }
            >
              <div className="filter-grid">
                <label>
                  <span>Field indikator peta</span>
                  <select
                    value={visualMode}
                    onChange={(event) => setVisualMode(event.target.value)}
                  >
                    {Object.entries(FIELD_OPTIONS).map(([key, option]) => (
                      <option key={key} value={key}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Status wilayah</span>
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                  >
                    <option value="all">Semua</option>
                    <option value="aman">Aman</option>
                    <option value="waspada">Waspada</option>
                    <option value="krisis">Krisis</option>
                  </select>
                </label>
                <label>
                  <span>Cari kabupaten/kota</span>
                  <div className="input-with-icon">
                    <Search size={15} />
                    <input
                      className="text-input"
                      type="text"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="Contoh: Sidoarjo"
                    />
                  </div>
                </label>
              </div>
            </SidebarSection>

            <SidebarSection
              title="Legenda Warna Peta"
              subtitle="Hijau aman, kuning waspada, merah krisis"
            >
              <div className="legend-list">
                {legendItems.map((item) => (
                  <div
                    key={item.label}
                    className={`legend-item legend-${item.tone}`}
                  >
                    <div>
                      <strong>{item.label}</strong>
                      <span>{item.hint}</span>
                    </div>
                    <StatusBadge status={item.tone} />
                  </div>
                ))}
              </div>
            </SidebarSection>

            <SidebarSection
              title="Perbandingan Wilayah"
              subtitle="Tabel dapat diurutkan dan menyorot wilayah terbaik/terburuk"
            >
              <div className="table-toolbar">
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="value">Urut dari yang Tertinggi</option>
                  <option value="alphabet">Urut Alfabet</option>
                </select>
                <div className="helper-text">
                  Menampilkan wilayah yang lolos filter saat ini.
                </div>
              </div>
              <div className="table-scroll">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th>Wilayah</th>
                      <th>Status</th>
                      <th>{activeMetric.label}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedComparisonRows.slice(0, 15).map((row) => {
                      const metricValue = getMetricValue(row, metricKey);
                      const gap = row.schoolRatios?.total - analytics.avgRatio;
                      const isBest = row.rank === 1;
                      const isWorst = row.rank === rows.length;
                      return (
                        <tr
                          key={row.kabupaten_key}
                          className={`${isBest ? "row-best" : ""} ${isWorst ? "row-worst" : ""}`}
                          onClick={() => setActive(row.kabupaten_key)}
                        >
                          <td>{row.kabupaten}</td>
                          <td>
                            <StatusBadge status={row.status} />
                          </td>
                          <td>
                            {formatCompact(metricValue, 2)} {activeMetric.unit}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </SidebarSection>
          </>
        )}
      </aside>

      {/* ── Tombol Buka Sidebar (muncul saat sidebar collapsed) ── */}
      {sidebarCollapsed && (
        <button
          type="button"
          onClick={() => setSidebarCollapsed(false)}
          aria-label="Buka sidebar"
          style={{
            position: "absolute",
            left: 0,
            top: "50%",
            transform: "translateY(-50%)",
            zIndex: 3000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 32,
            height: 72,
            borderRadius: "0 12px 12px 0",
            background: "linear-gradient(135deg, #3B82F6 0%, #38BDF8 100%)",
            border: "none",
            boxShadow: "3px 0 16px rgba(59,130,246,0.35)",
            cursor: "pointer",
            color: "#ffffff",
            transition: "width 0.2s ease, box-shadow 0.2s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.width = "40px";
            e.currentTarget.style.boxShadow =
              "4px 0 24px rgba(59,130,246,0.55)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.width = "32px";
            e.currentTarget.style.boxShadow =
              "3px 0 16px rgba(59,130,246,0.35)";
          }}
        >
          <PanelLeftOpen size={16} />
        </button>
      )}

      {!sidebarCollapsed && (
        <div
          className="sidebar-resizer"
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.clientX;
            const startWidth = sidebarWidth;

            const onMouseMove = (moveEvent) => {
              const newWidth = Math.max(
                280,
                Math.min(800, startWidth + (moveEvent.clientX - startX)),
              );
              setSidebarWidth(newWidth);
            };

            const onMouseUp = () => {
              document.removeEventListener("mousemove", onMouseMove);
              document.removeEventListener("mouseup", onMouseUp);
              document.body.style.cursor = "default";
            };

            document.body.style.cursor = "col-resize";
            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseup", onMouseUp);
          }}
        />
      )}

      <main className="map-panel" style={{ position: "relative" }}>
        <div className="map-topbar">
          <div>
            <div className="map-topbar-title">Peta Analitik Jawa Timur</div>
            <div className="map-topbar-subtitle">
              {activeField.label} • {activeMetric.label}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* Segmented Tab Control */}
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              background: "#f1f5f9",
              borderRadius: 14,
              padding: 4,
              border: "1px solid #e2e8f0",
            }}>
              {[
                { view: "map", label: "Peta", icon: MapPinned, activeColor: "linear-gradient(135deg,#2563eb,#3b82f6)" },
                { view: "dashboard", label: "Dashboard", icon: LayoutDashboard, activeColor: "linear-gradient(135deg,#7c3aed,#8b5cf6)" },
                { view: "formulas", label: "Rumus", icon: Calculator, activeColor: "linear-gradient(135deg,#0891b2,#06b6d4)" },
              ].map(({ view, label, icon: Icon, activeColor }) => (
                <button
                  key={view}
                  onClick={() => setCurrentView(view)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 14px",
                    borderRadius: 10,
                    border: "none",
                    cursor: "pointer",
                    fontWeight: 700,
                    fontSize: 13,
                    fontFamily: "inherit",
                    transition: "all 0.25s ease",
                    background: currentView === view ? activeColor : "transparent",
                    color: currentView === view ? "#ffffff" : "#475569",
                    boxShadow: currentView === view ? "0 4px 12px rgba(0,0,0,0.15)" : "none",
                  }}
                >
                  <Icon size={14} strokeWidth={2.5} />
                  {label}
                </button>
              ))}
            </div>

            {/* Dropdown Tahun Data */}
            <div style={{ position: "relative" }}>
              <Calendar size={15} strokeWidth={2.5} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#16a34a", pointerEvents: "none" }} />
              <select
                style={{
                  appearance: "none",
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 32px 8px 34px",
                  borderRadius: 999,
                  background: "linear-gradient(135deg,#f0fdf4,#dcfce7)",
                  border: "1px solid #86efac",
                  fontSize: 13,
                  fontWeight: 800,
                  color: "#16a34a",
                  cursor: "pointer",
                  outline: "none",
                  fontFamily: "inherit",
                  boxShadow: "0 2px 4px rgba(22, 163, 74, 0.1)"
                }}
              >
                <option value="2024">Data 2024</option>
              </select>
              <ChevronDown size={15} strokeWidth={2.5} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "#16a34a", pointerEvents: "none" }} />
            </div>
          </div>
        </div>

        {currentView === "map" ? (
          <>
            {activeRow ? (
              <div
                style={{
                  position: "absolute",
                  top: "88px",
                  left: "24px",
                  zIndex: 2000,
                  pointerEvents: "auto",
                  maxWidth: "calc(100% - 48px)",
                }}
              >
                <FloatingStaticsPanel
                  row={activeRow}
                  provinceAvgRatio={analytics.avgRatio}
                  onClose={() => setActive(null)}
                />
              </div>
            ) : null}

            <MapView
              selected={selected}
              setSelected={setSelected}
              active={active}
              setActive={setActive}
              statusFilter={statusFilter}
              metric={activeMetric}
              metricIndex={displayIndex}
              rows={displayRows}
              provinceAvgRatio={analytics.avgRatio}
              onSelect={(key) => setActive(key)}
            />

            <div className="map-footer-glass">
              <div>
                <strong>Insight cepat</strong>
                <span>
                  {analytics.best
                    ? `${analytics.best.kabupaten} tertinggi pada ${activeMetric.label.toLowerCase()}.`
                    : "Data belum cukup untuk insight."}
                </span>
              </div>
              <div>
                <strong>Filter aktif</strong>
                <span>
                  {statusFilter === "all"
                    ? "Semua status"
                    : getStatusLabel(statusFilter)}
                </span>
              </div>
            </div>
          </>
        ) : currentView === "dashboard" ? (
          <DataDashboard data={rows} />
        ) : currentView === "formulas" ? (
          <FormulaPage />
        ) : null}
      </main>
    </div>
  );
}
