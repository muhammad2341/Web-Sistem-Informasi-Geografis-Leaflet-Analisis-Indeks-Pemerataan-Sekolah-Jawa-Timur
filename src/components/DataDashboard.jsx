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
import {
  Search,
  Filter,
  Download,
  TrendingUp,
  Users,
  School,
  BookOpen,
  ChevronDown,
  BarChart3,
  PieChart as PieChartIcon,
  LineChart as LineChartIcon,
} from "lucide-react";
import {
  normalizeName,
  stripKind,
  computeRowMetrics,
  getMetricValue,
  formatNumber,
} from "../utils/educationAnalytics";

const COLORS = [
  "#3b82f6", // blue
  "#ef4444", // red
  "#10b981", // green
  "#f59e0b", // amber
  "#8b5cf6", // purple
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#14b8a6", // teal
];

const CHART_COLORS = {
  tk: "#ec4899",
  sd: "#3b82f6",
  smp: "#10b981",
  sma: "#f59e0b",
  total: "#8b5cf6",
};

export default function DataDashboard({ data = [] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortField, setSortField] = useState("kabupaten");
  const [sortOrder, setSortOrder] = useState("asc");
  const [selectedChart, setSelectedChart] = useState("schools");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Filter dan search data
  const filteredData = useMemo(() => {
    let result = [...data];

    // Apply search
    if (searchTerm.trim()) {
      result = result.filter((row) =>
        normalizeName(row.kabupaten)
          .toLowerCase()
          .includes(searchTerm.toLowerCase()),
      );
    }

    // Apply status filter
    if (filterStatus !== "all") {
      result = result.filter((row) => row.status === filterStatus);
    }

    return result;
  }, [data, searchTerm, filterStatus]);

  // Sort data
  const sortedData = useMemo(() => {
    const sorted = [...filteredData].sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      // Handle numeric fields
      if (sortField.includes("sekolah") || sortField.includes("penduduk")) {
        aVal = parseInt(aVal) || 0;
        bVal = parseInt(bVal) || 0;
      }

      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [filteredData, sortField, sortOrder]);

  // Pagination
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedData.slice(start, start + itemsPerPage);
  }, [sortedData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(sortedData.length / itemsPerPage);

  // Prepare chart data
  const schoolsChartData = useMemo(() => {
    return sortedData.slice(0, 10).map((row) => ({
      name: stripKind(row.kabupaten),
      TK: parseInt(row.sekolah_tk) || 0,
      SD: parseInt(row.sekolah_sd) || 0,
      SMP: parseInt(row.sekolah_smp) || 0,
      "SMA/SMK": parseInt(row.sekolah_sma_smk) || 0,
    }));
  }, [sortedData]);

  const apsChartData = useMemo(() => {
    return sortedData.slice(0, 15).map((row) => ({
      name: stripKind(row.kabupaten),
      "APS SD": parseFloat(row.aps_sd) || 0,
      "APS SMP": parseFloat(row.aps_smp) || 0,
      "APS SMA": parseFloat(row.aps_sma_smk) || 0,
    }));
  }, [sortedData]);

  const populationChartData = useMemo(() => {
    const grouped = {};
    sortedData.forEach((row) => {
      const kind = row.kabupaten.includes("Kota") ? "Kota" : "Kabupaten";
      if (!grouped[kind]) grouped[kind] = 0;
      grouped[kind] += parseInt(row.jumlah_penduduk) || 0;
    });

    return Object.entries(grouped).map(([name, value]) => ({
      name,
      value,
    }));
  }, [sortedData]);

  const statisticsData = useMemo(() => {
    const totalPopulation = sortedData.reduce(
      (sum, row) => sum + (parseInt(row.jumlah_penduduk) || 0),
      0,
    );
    const totalSchools = sortedData.reduce(
      (sum, row) =>
        sum +
        (parseInt(row.sekolah_tk) || 0) +
        (parseInt(row.sekolah_sd) || 0) +
        (parseInt(row.sekolah_smp) || 0) +
        (parseInt(row.sekolah_sma_smk) || 0),
      0,
    );
    const avgAPS =
      sortedData.reduce(
        (sum, row) =>
          sum +
          ((parseFloat(row.aps_sd) || 0) +
            (parseFloat(row.aps_smp) || 0) +
            (parseFloat(row.aps_sma_smk) || 0)) /
            3,
        0,
      ) / sortedData.length;

    return {
      totalPopulation,
      totalSchools,
      avgAPS: avgAPS.toFixed(2),
      totalDistricts: sortedData.length,
    };
  }, [sortedData]);

  const handleExportCSV = () => {
    const headers = [
      "Kabupaten",
      "Jumlah Penduduk",
      "TK",
      "SD",
      "SMP",
      "SMA/SMK",
      "APS SD",
      "APS SMP",
      "APS SMA",
      "Status",
    ];
    const rows = sortedData.map((row) => [
      row.kabupaten,
      row.jumlah_penduduk,
      row.sekolah_tk,
      row.sekolah_sd,
      row.sekolah_smp,
      row.sekolah_sma_smk,
      row.aps_sd,
      row.aps_smp,
      row.aps_sma_smk,
      row.status,
    ]);

    const csv = [
      headers.join(","),
      ...rows.map((r) => r.map((v) => `"${v || ""}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data-pendidikan-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  const StatCard = ({ icon: Icon, label, value, trend }) => (
    <motion.div whileHover={{ y: -4 }} className="insight-stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {formatNumber(value)}
          </p>
          {trend && (
            <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
              <TrendingUp size={14} />
              {trend}
            </p>
          )}
        </div>
        <div className="bg-blue-100 p-3 rounded-lg">
          <Icon size={24} className="text-blue-600" />
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="insight-page">
      <div className="insight-page-inner">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="insight-hero"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Data Analytics Dashboard
          </h1>
          <p className="text-gray-600">
            Analisis mendalam data pendidikan Jawa Timur dengan filter dan
            visualisasi
          </p>
        </motion.div>

        {/* Statistics Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="insight-grid-4"
        >
          <StatCard
            icon={Users}
            label="Total Penduduk"
            value={statisticsData.totalPopulation}
          />
          <StatCard
            icon={School}
            label="Total Sekolah"
            value={statisticsData.totalSchools}
          />
          <StatCard
            icon={BookOpen}
            label="Rata-rata APS"
            value={statisticsData.avgAPS}
          />
          <StatCard
            icon={Filter}
            label="Total Wilayah"
            value={statisticsData.totalDistricts}
          />
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="insight-surface"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Filter size={20} />
            Filter Data
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cari Wilayah
              </label>
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-3 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Ketik nama kabupaten..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white cursor-pointer"
              >
                <option value="all">Semua Status</option>
                <option value="aman">Aman</option>
                <option value="waspada">Waspada</option>
                <option value="krisis">Krisis</option>
              </select>
            </div>

            {/* Items Per Page */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Items Per Page
              </label>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(parseInt(e.target.value));
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white cursor-pointer"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Download size={18} />
              Export CSV
            </button>
            <div className="text-sm text-gray-600 ml-auto">
              Menampilkan {paginatedData.length} dari {sortedData.length} data
            </div>
          </div>
        </motion.div>

        {/* Charts Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="insight-surface"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Pilih Visualisasi
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6">
            <button
              onClick={() => setSelectedChart("schools")}
              className={`flex items-center gap-2 px-4 py-3 rounded-lg transition-all ${
                selectedChart === "schools"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              <BarChart3 size={18} />
              Jumlah Sekolah
            </button>
            <button
              onClick={() => setSelectedChart("aps")}
              className={`flex items-center gap-2 px-4 py-3 rounded-lg transition-all ${
                selectedChart === "aps"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              <LineChartIcon size={18} />
              APS Trend
            </button>
            <button
              onClick={() => setSelectedChart("population")}
              className={`flex items-center gap-2 px-4 py-3 rounded-lg transition-all ${
                selectedChart === "population"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              <PieChartIcon size={18} />
              Distribusi Populasi
            </button>
            <button
              onClick={() => setSelectedChart("comparison")}
              className={`flex items-center gap-2 px-4 py-3 rounded-lg transition-all ${
                selectedChart === "comparison"
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              <BarChart3 size={18} />
              Perbandingan
            </button>
          </div>

          {/* Charts */}
          <div className="bg-gray-50 rounded-lg p-4">
            {selectedChart === "schools" && (
              <motion.div
                key="schools"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h3 className="text-md font-semibold text-gray-900 mb-4">
                  Jumlah Sekolah per Jenjang (10 Teratas)
                </h3>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={schoolsChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      angle={-45}
                      textAnchor="end"
                      height={100}
                    />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="TK" fill={CHART_COLORS.tk} />
                    <Bar dataKey="SD" fill={CHART_COLORS.sd} />
                    <Bar dataKey="SMP" fill={CHART_COLORS.smp} />
                    <Bar dataKey="SMA/SMK" fill={CHART_COLORS.sma} />
                  </BarChart>
                </ResponsiveContainer>
              </motion.div>
            )}

            {selectedChart === "aps" && (
              <motion.div
                key="aps"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h3 className="text-md font-semibold text-gray-900 mb-4">
                  Angka Partisipasi Sekolah (APS) Trend
                </h3>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={apsChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      angle={-45}
                      textAnchor="end"
                      height={100}
                    />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="APS SD"
                      stroke={CHART_COLORS.sd}
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="APS SMP"
                      stroke={CHART_COLORS.smp}
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="APS SMA"
                      stroke={CHART_COLORS.sma}
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </motion.div>
            )}

            {selectedChart === "population" && (
              <motion.div
                key="population"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h3 className="text-md font-semibold text-gray-900 mb-4">
                  Distribusi Populasi Berdasarkan Jenis Wilayah
                </h3>
                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={populationChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) =>
                        `${name}: ${formatNumber(value)}`
                      }
                      outerRadius={120}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {populationChartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatNumber(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </motion.div>
            )}

            {selectedChart === "comparison" && (
              <motion.div
                key="comparison"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h3 className="text-md font-semibold text-gray-900 mb-4">
                  Perbandingan Sekolah vs Populasi (10 Teratas)
                </h3>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={schoolsChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      angle={-45}
                      textAnchor="end"
                      height={100}
                    />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Bar
                      yAxisId="left"
                      dataKey="SD"
                      fill={CHART_COLORS.sd}
                      opacity={0.7}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="SMP"
                      fill={CHART_COLORS.smp}
                      opacity={0.7}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Data Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="insight-surface overflow-hidden"
        >
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Data Tabel Detail
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">
                    <button
                      onClick={() => {
                        if (sortField === "kabupaten") {
                          setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                        } else {
                          setSortField("kabupaten");
                          setSortOrder("asc");
                        }
                      }}
                      className="flex items-center gap-1 hover:text-blue-600"
                    >
                      Kabupaten/Kota
                      {sortField === "kabupaten" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </button>
                  </th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-700">
                    <button
                      onClick={() => {
                        if (sortField === "jumlah_penduduk") {
                          setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                        } else {
                          setSortField("jumlah_penduduk");
                          setSortOrder("asc");
                        }
                      }}
                      className="flex items-center gap-1 ml-auto hover:text-blue-600"
                    >
                      Jumlah Penduduk
                      {sortField === "jumlah_penduduk" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </button>
                  </th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-700">
                    TK
                  </th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-700">
                    SD
                  </th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-700">
                    SMP
                  </th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-700">
                    SMA/SMK
                  </th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-700">
                    APS SD
                  </th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-700">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((row, idx) => (
                  <motion.tr
                    key={idx}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`border-b border-gray-200 hover:bg-blue-50 transition-colors ${
                      idx % 2 === 0 ? "bg-white" : "bg-gray-50"
                    }`}
                  >
                    <td className="px-6 py-3 font-medium text-gray-900">
                      {normalizeName(row.kabupaten)}
                    </td>
                    <td className="px-6 py-3 text-right text-gray-700">
                      {formatNumber(row.jumlah_penduduk)}
                    </td>
                    <td className="px-6 py-3 text-right text-gray-700">
                      {row.sekolah_tk || "-"}
                    </td>
                    <td className="px-6 py-3 text-right text-gray-700">
                      {row.sekolah_sd || "-"}
                    </td>
                    <td className="px-6 py-3 text-right text-gray-700">
                      {row.sekolah_smp || "-"}
                    </td>
                    <td className="px-6 py-3 text-right text-gray-700">
                      {row.sekolah_sma_smk || "-"}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                        {parseFloat(row.aps_sd).toFixed(2)}%
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                          row.status === "aman"
                            ? "bg-green-100 text-green-800"
                            : row.status === "waspada"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-red-100 text-red-800"
                        }`}
                      >
                        {row.status === "aman"
                          ? "Aman"
                          : row.status === "waspada"
                            ? "Waspada"
                            : row.status === "krisis"
                              ? "Krisis"
                              : row.status}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-t border-gray-200">
            <div className="text-sm text-gray-600">
              Halaman {currentPage} dari {totalPages}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Sebelumnya
              </button>
              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={currentPage === totalPages}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Selanjutnya
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
