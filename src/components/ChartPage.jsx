import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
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
  ScatterChart,
  Scatter,
} from "recharts";
import { ChevronDown } from "lucide-react";
import { stripKind, formatNumber } from "../utils/educationAnalytics";

const COLORS = {
  tk: "#ec4899",
  sd: "#3b82f6",
  smp: "#10b981",
  sma: "#f59e0b",
  total: "#8b5cf6",
};

const CHART_TYPES = [
  { key: "schools-by-level", label: "Jumlah Sekolah per Jenjang" },
  { key: "students-by-level", label: "Populasi Anak per Jenjang" },
  { key: "school-ratio", label: "Rasio Sekolah per 1000 Anak" },
  { key: "aps-comparison", label: "Perbandingan APS" },
  { key: "equity-distribution", label: "Distribusi Indeks Pemerataan" },
  { key: "density-vs-ratio", label: "Kepadatan vs Rasio Sekolah" },
  { key: "population-distribution", label: "Distribusi Populasi Penduduk" },
];

export default function ChartPage({ data = [] }) {
  const [selectedChart, setSelectedChart] = useState("schools-by-level");
  const [sortBy, setSortBy] = useState("name");

  const chartData = useMemo(() => {
    const mapped = data.map((row) => ({
      name: stripKind(row.kabupaten || "Unknown"),
      kabupaten: row.kabupaten,
      sekolah_tk: parseInt(row.sekolah_tk) || 0,
      sekolah_sd: parseInt(row.sekolah_sd) || 0,
      sekolah_smp: parseInt(row.sekolah_smp) || 0,
      sekolah_sma_smk: parseInt(row.sekolah_sma_smk) || 0,
      total_sekolah: parseInt(row.total_sekolah) || 0,
      penduduk_tk: parseInt(row.penduduk_tk) || 0,
      penduduk_sd: parseInt(row.penduduk_sd) || 0,
      penduduk_smp: parseInt(row.penduduk_smp) || 0,
      penduduk_sma: parseInt(row.penduduk_sma) || 0,
      jumlah_penduduk: parseInt(row.jumlah_penduduk) || 0,
      kepadatan: parseFloat(row.kepadatan) || 0,
      growth_rate: parseFloat(row.growth_rate) || 0,
      aps_sd: parseFloat(row.aps_sd) || 0,
      aps_smp: parseFloat(row.aps_smp) || 0,
      aps_sma_smk: parseFloat(row.aps_sma_smk) || 0,
      equity_index: parseFloat(row.equity_index) || 0,
      schoolRatios: row.schoolRatios || {},
    }));

    // Sort
    const sorted = [...mapped].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "schools") return b.total_sekolah - a.total_sekolah;
      if (sortBy === "equity") return b.equity_index - a.equity_index;
      return 0;
    });

    return sorted;
  }, [data, sortBy]);

  const aggregateData = useMemo(() => {
    const agg = {
      by_level: [
        {
          name: "TK",
          schools: chartData.reduce((sum, r) => sum + r.sekolah_tk, 0),
          students: chartData.reduce((sum, r) => sum + r.penduduk_tk, 0),
        },
        {
          name: "SD",
          schools: chartData.reduce((sum, r) => sum + r.sekolah_sd, 0),
          students: chartData.reduce((sum, r) => sum + r.penduduk_sd, 0),
        },
        {
          name: "SMP",
          schools: chartData.reduce((sum, r) => sum + r.sekolah_smp, 0),
          students: chartData.reduce((sum, r) => sum + r.penduduk_smp, 0),
        },
        {
          name: "SMA/SMK",
          schools: chartData.reduce((sum, r) => sum + r.sekolah_sma_smk, 0),
          students: chartData.reduce((sum, r) => sum + r.penduduk_sma, 0),
        },
      ],
      equity_status: [
        {
          name: "Aman (≥80)",
          value: data.filter((r) => r.status === "aman").length,
          fill: "#10b981",
        },
        {
          name: "Waspada (60-79)",
          value: data.filter((r) => r.status === "waspada").length,
          fill: "#f59e0b",
        },
        {
          name: "Krisis (<60)",
          value: data.filter((r) => r.status === "krisis").length,
          fill: "#ef4444",
        },
      ],
    };
    return agg;
  }, [chartData, data]);

  const renderChart = () => {
    switch (selectedChart) {
      case "schools-by-level":
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={aggregateData.by_level}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                }}
              />
              <Legend />
              <Bar
                dataKey="schools"
                fill={COLORS.total}
                name="Jumlah Sekolah"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        );

      case "students-by-level":
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={aggregateData.by_level}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                }}
              />
              <Legend />
              <Bar
                dataKey="students"
                fill="#3b82f6"
                name="Jumlah Anak"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        );

      case "school-ratio":
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData.slice(0, 15)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                angle={-45}
                textAnchor="end"
                height={100}
                stroke="#64748b"
              />
              <YAxis
                stroke="#64748b"
                label={{
                  value: "/1000 anak",
                  angle: -90,
                  position: "insideLeft",
                }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                }}
                formatter={(value) => formatNumber(value, 2)}
              />
              <Legend />
              <Bar
                dataKey="schoolRatios.total"
                fill={COLORS.total}
                name="Rasio Total"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        );

      case "aps-comparison":
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData.slice(0, 15)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                angle={-45}
                textAnchor="end"
                height={100}
                stroke="#64748b"
              />
              <YAxis
                stroke="#64748b"
                domain={[0, 100]}
                label={{ value: "%", angle: -90, position: "insideLeft" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                }}
                formatter={(value) => formatNumber(value, 1)}
              />
              <Legend />
              <Bar
                dataKey="aps_sd"
                fill={COLORS.sd}
                name="APS SD"
                radius={[8, 8, 0, 0]}
              />
              <Bar
                dataKey="aps_smp"
                fill={COLORS.smp}
                name="APS SMP"
                radius={[8, 8, 0, 0]}
              />
              <Bar
                dataKey="aps_sma_smk"
                fill={COLORS.sma}
                name="APS SMA/SMK"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        );

      case "equity-distribution":
        return (
          <div className="flex flex-col items-center gap-4">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={aggregateData.equity_status}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {aggregateData.equity_status.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-3 gap-4 w-full max-w-md mt-4">
              {aggregateData.equity_status.map((item) => (
                <div
                  key={item.name}
                  className="bg-slate-50 p-3 rounded-lg text-center"
                >
                  <div
                    className="w-4 h-4 rounded-full mx-auto mb-2"
                    style={{ backgroundColor: item.fill }}
                  />
                  <p className="text-xs font-semibold text-slate-700">
                    {item.name}
                  </p>
                  <p className="text-lg font-bold text-slate-900">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );

      case "density-vs-ratio":
        return (
          <ResponsiveContainer width="100%" height={400}>
            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="kepadatan"
                name="Kepadatan Penduduk"
                stroke="#64748b"
              />
              <YAxis
                dataKey="schoolRatios.total"
                name="Rasio Sekolah"
                stroke="#64748b"
              />
              <Tooltip
                cursor={{ strokeDasharray: "3 3" }}
                contentStyle={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                }}
                formatter={(value) => formatNumber(value, 2)}
              />
              <Scatter name="Wilayah" data={chartData} fill={COLORS.total} />
            </ScatterChart>
          </ResponsiveContainer>
        );

      case "population-distribution":
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData.slice(0, 15)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                angle={-45}
                textAnchor="end"
                height={100}
                stroke="#64748b"
              />
              <YAxis stroke="#64748b" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                }}
                formatter={(value) => value.toLocaleString("id-ID")}
              />
              <Legend />
              <Bar
                dataKey="jumlah_penduduk"
                fill="#06b6d4"
                name="Total Penduduk"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        );

      default:
        return (
          <div className="text-center text-slate-500 py-8">
            Pilih chart untuk ditampilkan
          </div>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="insight-page"
    >
      <div className="insight-page-inner">
        {/* Header */}
        <div className="insight-hero">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            Visualisasi Data Pendidikan
          </h2>
          <p className="text-slate-600 mb-6">
            Analisis mendalam melalui berbagai jenis visualisasi data pendidikan
            Jawa Timur
          </p>

          {/* Chart Selection and Sorting */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Pilih Visualisasi
              </label>
              <select
                value={selectedChart}
                onChange={(e) => setSelectedChart(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {CHART_TYPES.map((chart) => (
                  <option key={chart.key} value={chart.key}>
                    {chart.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Urutkan Data
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="name">Nama Wilayah</option>
                <option value="schools">Jumlah Sekolah</option>
                <option value="equity">Indeks Pemerataan</option>
              </select>
            </div>
          </div>
        </div>

        {/* Chart Container */}
        <div className="insight-surface">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">
              {CHART_TYPES.find((c) => c.key === selectedChart)?.label}
            </h3>
          </div>
          <div className="w-full flex justify-center">{renderChart()}</div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="insight-stat-card">
            <p className="text-slate-600 text-sm font-semibold mb-2">
              Total Sekolah
            </p>
            <p className="text-3xl font-bold text-blue-600">
              {chartData
                .reduce((sum, r) => sum + r.total_sekolah, 0)
                .toLocaleString("id-ID")}
            </p>
          </div>
          <div className="insight-stat-card">
            <p className="text-slate-600 text-sm font-semibold mb-2">
              Total Anak Usia Sekolah
            </p>
            <p className="text-3xl font-bold text-green-600">
              {chartData
                .reduce(
                  (sum, r) =>
                    sum +
                    r.penduduk_tk +
                    r.penduduk_sd +
                    r.penduduk_smp +
                    r.penduduk_sma,
                  0,
                )
                .toLocaleString("id-ID")}
            </p>
          </div>
          <div className="insight-stat-card">
            <p className="text-slate-600 text-sm font-semibold mb-2">
              Total Penduduk
            </p>
            <p className="text-3xl font-bold text-purple-600">
              {chartData
                .reduce((sum, r) => sum + r.jumlah_penduduk, 0)
                .toLocaleString("id-ID")}
            </p>
          </div>
          <div className="insight-stat-card">
            <p className="text-slate-600 text-sm font-semibold mb-2">
              Rata-rata APS
            </p>
            <p className="text-3xl font-bold text-amber-600">
              {formatNumber(
                chartData.reduce(
                  (sum, r) => sum + r.aps_sd + r.aps_smp + r.aps_sma_smk,
                  0,
                ) /
                  (chartData.length * 3) || 0,
                1,
              )}
              %
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
