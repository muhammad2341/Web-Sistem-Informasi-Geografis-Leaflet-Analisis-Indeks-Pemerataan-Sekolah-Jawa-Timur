import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  Users,
  School,
  BookOpen,
  BarChart3,
  PieChart as PieChartIcon,
  LineChart as LineChartIcon,
  Filter,
  MapPinned,
  ChevronDown,
} from "lucide-react";
import { stripKind, formatNumber } from "../utils/educationAnalytics";

/* ──────────────────────────────────────────────────────── */
const CHART_COLORS = {
  tk: "#ec4899",
  sd: "#3b82f6",
  smp: "#10b981",
  sma: "#f59e0b",
  total: "#8b5cf6",
};

const PIE_COLORS = [
  "#3b82f6", // blue
  "#ef4444", // red
  "#10b981", // green
  "#f59e0b", // amber
  "#8b5cf6", // purple
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#14b8a6", // teal
];

function StatCard({ icon: Icon, label, value, trend, color, bg }) {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300 }}
      style={{
        background: "#ffffff",
        borderRadius: 20,
        padding: "20px",
        boxShadow: "0 10px 30px rgba(15,23,42,0.05)",
        border: "1px solid #f1f5f9",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div style={{ position: "relative", zIndex: 1 }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          {label}
        </p>
        <h3 style={{ margin: "4px 0 0", fontSize: 28, fontWeight: 900, color: "#0f172a", letterSpacing: "-0.02em" }}>
          {value}
        </h3>
        {trend && (
          <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 8 }}>
            <span style={{ display: "flex", alignItems: "center", background: "#dcfce7", color: "#16a34a", padding: "2px 6px", borderRadius: 6, fontSize: 11, fontWeight: 800 }}>
              <TrendingUp size={12} style={{ marginRight: 3 }} /> {trend}
            </span>
            <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>vs Rata-rata</span>
          </div>
        )}
      </div>
      <div style={{
        width: 56, height: 56, borderRadius: 16, background: bg,
        display: "flex", alignItems: "center", justifyContent: "center",
        position: "relative", zIndex: 1, boxShadow: `0 8px 20px ${bg}66`
      }}>
        <Icon size={28} color={color} strokeWidth={2} />
      </div>
      
      {/* Decorative background blob */}
      <div style={{
        position: "absolute", right: -20, bottom: -20, width: 100, height: 100,
        borderRadius: "50%", background: bg, opacity: 0.2, filter: "blur(20px)", zIndex: 0
      }} />
    </motion.div>
  );
}

/* ──────────────────────────────────────────────────────── */
export default function DataDashboard({ data = [] }) {
  const [selectedChart, setSelectedChart] = useState("schools");
  const [topN, setTopN] = useState(10);

  // Basic Stats
  const statisticsData = useMemo(() => {
    let totalPop = 0, totalSch = 0, totalAps = 0, validApsCount = 0;

    data.forEach(row => {
      totalPop += parseInt(row.jumlah_penduduk) || 0;
      totalSch += (parseInt(row.sekolah_tk) || 0) + (parseInt(row.sekolah_sd) || 0) + (parseInt(row.sekolah_smp) || 0) + (parseInt(row.sekolah_sma_smk) || 0);
      
      const apsVal = ((parseFloat(row.aps_sd) || 0) + (parseFloat(row.aps_smp) || 0) + (parseFloat(row.aps_sma_smk) || 0)) / 3;
      if (apsVal > 0) {
        totalAps += apsVal;
        validApsCount++;
      }
    });

    return {
      totalPopulation: totalPop,
      totalSchools: totalSch,
      avgAPS: validApsCount ? (totalAps / validApsCount).toFixed(1) : "0.0",
      totalDistricts: data.length,
    };
  }, [data]);

  // Filter Data
  const filteredData = useMemo(() => {
    let result = [...data];
    // Default sort by index (if exists) or by population desc
    return result.sort((a, b) => {
      const idxA = parseFloat(a.equity_index) || 0;
      const idxB = parseFloat(b.equity_index) || 0;
      if (idxA !== idxB) return idxB - idxA;
      return (parseInt(b.jumlah_penduduk) || 0) - (parseInt(a.jumlah_penduduk) || 0);
    });
  }, [data]);

  // Apply Top N limitation
  const displayData = useMemo(() => {
    if (topN === "all") return filteredData;
    return filteredData.slice(0, parseInt(topN));
  }, [filteredData, topN]);

  // Chart Data Preparations
  const schoolsChartData = useMemo(() => {
    return displayData.map((row) => ({
      name: stripKind(row.kabupaten),
      TK: parseInt(row.sekolah_tk) || 0,
      SD: parseInt(row.sekolah_sd) || 0,
      SMP: parseInt(row.sekolah_smp) || 0,
      "SMA/SMK": parseInt(row.sekolah_sma_smk) || 0,
    }));
  }, [displayData]);

  const apsChartData = useMemo(() => {
    return displayData.map((row) => ({
      name: stripKind(row.kabupaten),
      "APS SD": parseFloat(row.aps_sd) || 0,
      "APS SMP": parseFloat(row.aps_smp) || 0,
      "APS SMA": parseFloat(row.aps_sma_smk) || 0,
    }));
  }, [displayData]);

  const populationChartData = useMemo(() => {
    const grouped = {};
    displayData.forEach((row) => {
      const kind = row.kabupaten.toLowerCase().includes("kota") ? "Kota" : "Kabupaten";
      if (!grouped[kind]) grouped[kind] = 0;
      grouped[kind] += parseInt(row.jumlah_penduduk) || 0;
    });

    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [displayData]);

  // Top N Options
  const topNOptions = [5, 10, 15, 20, 30, "all"];

  return (
    <div style={{ height: "100%", overflowY: "auto", background: "#f8fafc" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 24px 48px" }}>
        
        {/* ── HEADER & CARDS ── */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ margin: "0 0 8px", fontSize: 28, fontWeight: 900, color: "#0f172a", letterSpacing: "-0.02em" }}>
            Visualisasi Data Pendidikan
          </h1>
          <p style={{ margin: 0, fontSize: 15, color: "#64748b" }}>
            Eksplorasi dan analisis tren data pendidikan di Jawa Timur dengan grafik interaktif.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20, marginBottom: 36 }}
        >
          <StatCard
            icon={Users}
            label="Total Populasi"
            value={formatNumber(statisticsData.totalPopulation)}
            color="#3b82f6" bg="#eff6ff"
          />
          <StatCard
            icon={School}
            label="Fasilitas Sekolah"
            value={formatNumber(statisticsData.totalSchools)}
            color="#8b5cf6" bg="#f5f3ff"
          />
          <StatCard
            icon={BookOpen}
            label="Rata-rata APS"
            value={`${statisticsData.avgAPS}%`}
            color="#10b981" bg="#ecfdf5"
          />
          <StatCard
            icon={MapPinned}
            label="Wilayah Tercakup"
            value={statisticsData.totalDistricts}
            color="#f59e0b" bg="#fffbeb"
          />
        </motion.div>

        {/* ── CONTROLS & CHARTS ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: "#ffffff",
            borderRadius: 24,
            padding: "28px",
            boxShadow: "0 10px 40px rgba(15,23,42,0.04)",
            border: "1px solid #f1f5f9"
          }}
        >
          {/* Top Controls */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 20, marginBottom: 28 }}>
            
            {/* Chart Type Selector */}
            <div style={{ display: "flex", gap: 8, background: "#f8fafc", padding: 6, borderRadius: 16, border: "1px solid #e2e8f0" }}>
              {[
                { id: "schools", label: "Jumlah Sekolah", icon: BarChart3 },
                { id: "aps", label: "Tren APS", icon: LineChartIcon },
                { id: "population", label: "Populasi", icon: PieChartIcon },
                { id: "comparison", label: "Perbandingan", icon: BarChart3 },
              ].map(chart => (
                <button
                  key={chart.id}
                  onClick={() => setSelectedChart(chart.id)}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "10px 16px", borderRadius: 12, border: "none",
                    background: selectedChart === chart.id ? "#ffffff" : "transparent",
                    color: selectedChart === chart.id ? "#2563eb" : "#64748b",
                    boxShadow: selectedChart === chart.id ? "0 4px 12px rgba(37,99,235,0.1)" : "none",
                    fontWeight: 700, fontSize: 13, cursor: "pointer", transition: "all 0.2s"
                  }}
                >
                  <chart.icon size={16} strokeWidth={2.5} />
                  {chart.label}
                </button>
              ))}
            </div>

            {/* Filter & Top N */}
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#f8fafc", padding: "6px 16px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
                <span style={{ color: "#64748b", fontSize: 13, fontWeight: 700 }}>Tampilkan:</span>
                <select
                  value={topN}
                  onChange={(e) => setTopN(e.target.value)}
                  style={{ background: "transparent", border: "none", outline: "none", color: "#0f172a", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
                >
                  {topNOptions.map(n => (
                    <option key={n} value={n}>{n === "all" ? "Semua Data" : `Top ${n}`}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Chart Rendering Area */}
          <div style={{
            background: "#f8fafc", borderRadius: 20, padding: "24px",
            border: "1px solid #e2e8f0", minHeight: 460, position: "relative"
          }}>
            <AnimatePresence mode="wait">
              {/* --- SCHOOLS CHART --- */}
              {selectedChart === "schools" && (
                <motion.div key="schools" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} style={{ height: 420 }}>
                  <h3 style={{ margin: "0 0 20px", fontSize: 16, fontWeight: 800, color: "#0f172a", textAlign: "center" }}>
                    Jumlah Sekolah per Jenjang (Tertinggi)
                  </h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={schoolsChartData} margin={{ top: 10, right: 10, left: 0, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} dy={10} />
                      <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} dx={-10} />
                      <Tooltip
                        cursor={{ fill: "rgba(226, 232, 240, 0.4)" }}
                        contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", fontWeight: 600, fontSize: 13 }}
                      />
                      <Legend wrapperStyle={{ paddingTop: 20 }} />
                      <Bar dataKey="TK" stackId="a" fill={CHART_COLORS.tk} radius={[0, 0, 4, 4]} />
                      <Bar dataKey="SD" stackId="a" fill={CHART_COLORS.sd} />
                      <Bar dataKey="SMP" stackId="a" fill={CHART_COLORS.smp} />
                      <Bar dataKey="SMA/SMK" stackId="a" fill={CHART_COLORS.sma} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </motion.div>
              )}

              {/* --- APS CHART --- */}
              {selectedChart === "aps" && (
                <motion.div key="aps" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} style={{ height: 420 }}>
                  <h3 style={{ margin: "0 0 20px", fontSize: 16, fontWeight: 800, color: "#0f172a", textAlign: "center" }}>
                    Perbandingan Angka Partisipasi Sekolah (APS)
                  </h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={apsChartData} margin={{ top: 10, right: 10, left: 0, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} dy={10} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} dx={-10} />
                      <Tooltip
                        contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", fontWeight: 600, fontSize: 13 }}
                      />
                      <Legend wrapperStyle={{ paddingTop: 20 }} />
                      <Line type="monotone" dataKey="APS SD" stroke={CHART_COLORS.sd} strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                      <Line type="monotone" dataKey="APS SMP" stroke={CHART_COLORS.smp} strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                      <Line type="monotone" dataKey="APS SMA" stroke={CHART_COLORS.sma} strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </motion.div>
              )}

              {/* --- POPULATION PIE --- */}
              {selectedChart === "population" && (
                <motion.div key="population" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} style={{ height: 420, display: "flex", flexDirection: "column" }}>
                  <h3 style={{ margin: "0 0 20px", fontSize: 16, fontWeight: 800, color: "#0f172a", textAlign: "center" }}>
                    Distribusi Total Penduduk Berdasarkan Jenis Wilayah
                  </h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={populationChartData}
                        cx="50%" cy="50%"
                        innerRadius={100}
                        outerRadius={140}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
                        labelLine={false}
                        stroke="none"
                      >
                        {populationChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatNumber(value)}
                        contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", fontWeight: 600, fontSize: 13 }}
                      />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                </motion.div>
              )}

              {/* --- COMPARISON BAR --- */}
              {selectedChart === "comparison" && (
                <motion.div key="comparison" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} style={{ height: 420 }}>
                  <h3 style={{ margin: "0 0 20px", fontSize: 16, fontWeight: 800, color: "#0f172a", textAlign: "center" }}>
                    Perbandingan Kapasitas Jenjang Pendidikan
                  </h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={schoolsChartData} margin={{ top: 10, right: 10, left: 0, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} dy={10} />
                      <YAxis yAxisId="left" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} dx={-10} />
                      <Tooltip
                        cursor={{ fill: "rgba(226, 232, 240, 0.4)" }}
                        contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", fontWeight: 600, fontSize: 13 }}
                      />
                      <Legend wrapperStyle={{ paddingTop: 20 }} />
                      <Bar yAxisId="left" dataKey="SD" fill={CHART_COLORS.sd} radius={[4, 4, 0, 0]} barSize={12} />
                      <Bar yAxisId="left" dataKey="SMP" fill={CHART_COLORS.smp} radius={[4, 4, 0, 0]} barSize={12} />
                      <Bar yAxisId="left" dataKey="SMA/SMK" fill={CHART_COLORS.sma} radius={[4, 4, 0, 0]} barSize={12} />
                    </BarChart>
                  </ResponsiveContainer>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <div style={{ height: 32 }} />
      </div>
    </div>
  );
}
