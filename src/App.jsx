import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Layers3,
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
  Gauge,
  BarChart,
  Table2,
} from "lucide-react";
import MapView from "./components/MapView";
import DataDashboard from "./components/DataDashboard";
import RawDataDashboard from "./components/RawDataDashboard";
import ChartPage from "./components/ChartPage";
import { FloatingStaticsPanel } from "./components/FloatingInfoPanels";
import {
  HeaderBadge,
  InfoCard,
  ProgressIndicator,
  RankingList,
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
    label: "Rasio Sekolah",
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
  const [rankingTab, setRankingTab] = useState("best");
  const [sortBy, setSortBy] = useState("rank");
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
      if (sortBy === "value") return bMetric - aMetric;
      if (sortBy === "alphabet")
        return String(a.kabupaten || "").localeCompare(
          String(b.kabupaten || ""),
        );
      return a.rank - b.rank;
    });
    return next;
  }, [filteredRows, metricKey, sortBy]);

  const rankingItems = useMemo(() => {
    if (rankingTab === "best") return [...displayRows].slice(0, 8);
    return [...displayRows].slice(-8).reverse();
  }, [rankingTab, displayRows]);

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
      label: "Wilayah krisis",
      value: analytics.crisisCount.toLocaleString("id-ID"),
      note: "Berdasar indeks pemerataan",
      icon: WidgetIcons.AlertTriangle,
      tone: "danger",
    },
    {
      label: "Rasio rata-rata sekolah",
      value: formatCompact(analytics.avgRatio, 2),
      note: "/1000 anak usia sekolah",
      icon: WidgetIcons.BarChart3,
      tone: "warning",
    },
    {
      label: "Wilayah terbaik",
      value: analytics.best?.kabupaten || "-",
      note: analytics.best
        ? `Index ${formatCompact(analytics.best.equity_index, 1)}`
        : "Belum ada data",
      icon: WidgetIcons.Sparkles,
      tone: "success",
    },
    {
      label: "Wilayah terendah",
      value: analytics.worst?.kabupaten || "-",
      note: analytics.worst
        ? `Index ${formatCompact(analytics.worst.equity_index, 1)}`
        : "Belum ada data",
      icon: WidgetIcons.ShieldAlert,
      tone: "danger",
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
              <ProgressIndicator
                value={analytics.provinceAvgIndex || 0}
                label="Indeks rata-rata provinsi"
              />
            </SidebarSection>

            <div className="ranking-tabs">
              <button
                type="button"
                className={rankingTab === "best" ? "active" : ""}
                onClick={() => setRankingTab("best")}
              >
                Terbaik
              </button>
              <button
                type="button"
                className={rankingTab === "worst" ? "active" : ""}
                onClick={() => setRankingTab("worst")}
              >
                Terburuk
              </button>
            </div>

            <SidebarSection
              title={
                rankingTab === "best" ? "Ranking Terbaik" : "Ranking Terburuk"
              }
              subtitle="Berdasarkan indeks pemerataan"
            >
              <RankingList
                title={
                  rankingTab === "best"
                    ? "5 wilayah terbaik"
                    : "5 wilayah terburuk"
                }
                items={rankingItems}
                variant={rankingTab}
                activeKey={activeRow?.kabupaten_key}
                onSelect={(item) => setActive(item.kabupaten_key)}
              />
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
                  <option value="rank">Urut ranking</option>
                  <option value="value">Urut nilai indikator</option>
                  <option value="alphabet">Urut alfabet</option>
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
                      <th>Indeks</th>
                      <th>{activeMetric.label}</th>
                      <th>Gap</th>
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
                          <td>{formatCompact(row.equity_index, 1)}</td>
                          <td>
                            {formatCompact(metricValue, 2)} {activeMetric.unit}
                          </td>
                          <td>{formatCompact(gap, 2)}</td>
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
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-white/50 rounded-lg p-1">
              <button
                onClick={() => setCurrentView("map")}
                className={`px-4 py-2 rounded-md transition-all font-medium ${
                  currentView === "map"
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-gray-700 hover:bg-white/50"
                }`}
              >
                Peta
              </button>
              <button
                onClick={() => setCurrentView("dashboard")}
                className={`px-4 py-2 rounded-md transition-all font-medium ${
                  currentView === "dashboard"
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-gray-700 hover:bg-white/50"
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setCurrentView("charts")}
                className={`px-4 py-2 rounded-md transition-all font-medium ${
                  currentView === "charts"
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-gray-700 hover:bg-white/50"
                }`}
              >
                Chart
              </button>
              <button
                onClick={() => setCurrentView("raw-data")}
                className={`px-4 py-2 rounded-md transition-all font-medium ${
                  currentView === "raw-data"
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-gray-700 hover:bg-white/50"
                }`}
              >
                Data Mentah
              </button>
            </div>
            <div className="map-topbar-chip">
              <Target size={14} />
              <span>{activeField.label} • semua jenjang</span>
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
        ) : currentView === "charts" ? (
          <ChartPage data={rows} />
        ) : currentView === "raw-data" ? (
          <RawDataDashboard data={rows} />
        ) : null}
      </main>
    </div>
  );
}
