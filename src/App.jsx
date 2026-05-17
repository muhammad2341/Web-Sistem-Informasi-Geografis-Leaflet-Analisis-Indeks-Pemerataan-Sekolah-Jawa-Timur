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
} from "lucide-react";
import MapView from "./components/MapView";
import { FloatingStaticsPanel } from "./components/FloatingInfoPanels";
import {
  HeaderBadge,
  FormulaAccordion,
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

const VISUAL_MODES = [
  { key: "school_count", label: "Jumlah sekolah", icon: School },
  { key: "school_ratio", label: "Rasio sekolah", icon: BarChart3 },
  { key: "aps", label: "APS", icon: TrendingUp },
  { key: "equity", label: "Indeks pemerataan", icon: Gauge },
];

const LEVELS = [
  { key: "all", label: "Semua jenjang" },
  { key: "tk", label: "TK" },
  { key: "sd", label: "SD" },
  { key: "smp", label: "SMP" },
  { key: "sma", label: "SMA/SMK" },
];

function getVisualModeLabel(mode) {
  return (
    VISUAL_MODES.find((item) => item.key === mode)?.label || "Indeks pemerataan"
  );
}

function getMetricUnit(metricKey) {
  if (metricKey.includes("per_1000")) return "/1000 anak";
  if (metricKey.startsWith("aps_")) return "%";
  if (metricKey === "equity_index") return "/100";
  return "unit";
}

function formatCompact(value, digits = 2) {
  if (!Number.isFinite(value)) return "N/A";
  if (Math.abs(value) >= 1000) return Math.round(value).toLocaleString("id-ID");
  return value.toFixed(digits);
}

function buildDisplayMetricIndex(rows, metricKey) {
  const byId = {};
  const byBare = {};

  rows.forEach((row) => {
    const id =
      row.kabupaten_key || normalizeName(row.kabupaten) || String(row.id);
    const value = getMetricValue(row, metricKey);
    const item = {
      value,
      status: row.status,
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
  const [visualMode, setVisualMode] = useState("equity");
  const [educationLevel, setEducationLevel] = useState("all");
  const [metricKey, setMetricKey] = useState("equity_index");
  const [searchTerm, setSearchTerm] = useState("");
  const [rankingTab, setRankingTab] = useState("best");
  const [sortBy, setSortBy] = useState("rank");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(360);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  const metricCatalog = useMemo(
    () => createMetricCatalog(educationLevel, visualMode),
    [educationLevel, visualMode],
  );

  useEffect(() => {
    if (!metricCatalog.some((metric) => metric.key === metricKey)) {
      setMetricKey(metricCatalog[0]?.key || "equity_index");
    }
  }, [metricCatalog, metricKey]);

  const activeMetric = useMemo(() => {
    return (
      metricCatalog.find((item) => item.key === metricKey) ||
      metricCatalog[0] || {
        key: "equity_index",
        label: "Indeks pemerataan",
        unit: "/100",
      }
    );
  }, [metricCatalog, metricKey]);

  const displayIndex = useMemo(
    () => buildDisplayMetricIndex(rows, metricKey),
    [metricKey, rows],
  );

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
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
  }, [rows, searchTerm, statusFilter]);

  const activeRow = active
    ? rows.find((row) => row.kabupaten_key === active)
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
    if (rankingTab === "best") return [...rows].slice(0, 8);
    return [...rows].slice(-8).reverse();
  }, [rankingTab, rows]);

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
    { label: "Aman", tone: "aman", hint: ">= 80" },
    { label: "Waspada", tone: "waspada", hint: "60 - 79" },
    { label: "Krisis", tone: "krisis", hint: "< 60" },
  ];

  const formulaItems = [
    {
      title: "Apa itu APS?",
      description:
        "APS atau Angka Partisipasi Sekolah menunjukkan persentase anak usia sekolah yang sedang bersekolah. Nilai yang lebih tinggi berarti akses pendidikan lebih baik.",
    },
    {
      title: "Bagaimana rasio sekolah dihitung?",
      description:
        "Rasio sekolah = total sekolah dibagi jumlah penduduk usia sekolah dikali 1000. Semakin tinggi rasio, semakin baik ketersediaan fasilitas pendidikan.",
      formula: "rasio = total_sekolah / jumlah_penduduk_usia_sekolah × 1000",
    },
    {
      title: "Bagaimana indeks pemerataan dihitung?",
      description:
        "Indeks pemerataan menggabungkan rasio sekolah, APS, growth rate, dan kepadatan untuk membaca keseimbangan fasilitas pendidikan antar wilayah.",
      formula:
        "score = (0.4 × rasio_sekolah) + (0.3 × APS) + (0.2 × growth_rate) - (0.1 × kepadatan)",
    },
    {
      title: "Bagaimana status wilayah ditentukan?",
      description:
        "Aman ketika skor >= 80, Waspada untuk skor 60–79, dan Krisis untuk skor di bawah 60.",
      formula: "Aman ≥ 80 | Waspada 60–79 | Krisis < 60",
    },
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
              subtitle="Atur indikator visualisasi dan status wilayah"
              action={
                <RefreshCcw
                  size={14}
                  className="section-action"
                  onClick={() => setMetricKey(activeMetric.key)}
                />
              }
            >
              <div className="filter-grid">
                <label>
                  <span>Mode visualisasi</span>
                  <select
                    value={visualMode}
                    onChange={(event) => setVisualMode(event.target.value)}
                  >
                    {VISUAL_MODES.map((mode) => (
                      <option key={mode.key} value={mode.key}>
                        {mode.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Jenjang pendidikan</span>
                  <select
                    value={educationLevel}
                    onChange={(event) => setEducationLevel(event.target.value)}
                  >
                    {LEVELS.map((level) => (
                      <option key={level.key} value={level.key}>
                        {level.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Indikator peta</span>
                  <select
                    value={metricKey}
                    onChange={(event) => setMetricKey(event.target.value)}
                  >
                    {metricCatalog.map((metric) => (
                      <option key={metric.key} value={metric.key}>
                        {metric.label}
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
              title="Legenda Status"
              subtitle="Pembacaan cepat kualitas wilayah"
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

            <SidebarSection
              title="Penjelasan Indikator"
              subtitle="Panduan singkat untuk pengguna awam"
            >
              <FormulaAccordion
                title="Bagaimana indikator dihitung?"
                items={formulaItems}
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
            e.currentTarget.style.boxShadow = "4px 0 24px rgba(59,130,246,0.55)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.width = "32px";
            e.currentTarget.style.boxShadow = "3px 0 16px rgba(59,130,246,0.35)";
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
              {getVisualModeLabel(visualMode)} • {activeMetric.label}
            </div>
          </div>
          <div className="map-topbar-chip">
            <Target size={14} />
            <span>{metricCatalog.length} indikator aktif</span>
          </div>
        </div>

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
          rows={rows}
          provinceAvgRatio={analytics.avgRatio}
          onSelect={(key) => setActive(key)}
        />

        <div className="map-footer-glass">
          <div>
            <strong>Insight cepat</strong>
            <span>
              {analytics.best
                ? `${analytics.best.kabupaten} tertinggi pada indeks pemerataan.`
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
      </main>
    </div>
  );
}
