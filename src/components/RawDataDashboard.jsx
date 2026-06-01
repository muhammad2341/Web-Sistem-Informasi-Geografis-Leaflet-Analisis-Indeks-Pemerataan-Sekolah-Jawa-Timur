import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Filter,
  Download,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  normalizeName,
  stripKind,
  formatNumber,
} from "../utils/educationAnalytics";

const COLUMN_GROUPS = {
  lokasi: {
    label: "Lokasi",
    columns: ["kabupaten"],
  },
  penduduk: {
    label: "Data Penduduk",
    columns: ["jumlah_penduduk", "kepadatan", "growth_rate"],
  },
  sekolah: {
    label: "Jumlah Sekolah",
    columns: [
      "sekolah_tk",
      "sekolah_sd",
      "sekolah_smp",
      "sekolah_sma_smk",
      "total_sekolah",
    ],
  },
  usia_sekolah: {
    label: "Populasi Usia Sekolah",
    columns: ["penduduk_tk", "penduduk_sd", "penduduk_smp", "penduduk_sma"],
  },
  aps: {
    label: "Angka Partisipasi Sekolah (APS)",
    columns: ["aps_sd", "aps_smp", "aps_sma_smk"],
  },
  analisis: {
    label: "Analisis",
    columns: ["equity_index", "status", "rank"],
  },
};

const COLUMN_LABELS = {
  kabupaten: "Wilayah",
  jumlah_penduduk: "Jumlah Penduduk",
  kepadatan: "Kepadatan",
  growth_rate: "Growth Rate",
  sekolah_tk: "Sekolah TK",
  sekolah_sd: "Sekolah SD",
  sekolah_smp: "Sekolah SMP",
  sekolah_sma_smk: "Sekolah SMA/SMK",
  total_sekolah: "Total Sekolah",
  penduduk_tk: "Anak TK",
  penduduk_sd: "Anak SD",
  penduduk_smp: "Anak SMP",
  penduduk_sma: "Anak SMA",
  aps_sd: "APS SD",
  aps_smp: "APS SMP",
  aps_sma_smk: "APS SMA/SMK",
  equity_index: "Indeks Pemerataan",
  status: "Status",
  rank: "Ranking",
};

function formatCellValue(value, columnKey) {
  if (value === null || value === undefined) return "-";

  if (columnKey === "equity_index") {
    return Number.isFinite(value) ? formatNumber(value, 1) : "-";
  }

  if (columnKey === "status") {
    const statusColors = {
      aman: "bg-green-100 text-green-800",
      waspada: "bg-yellow-100 text-yellow-800",
      krisis: "bg-red-100 text-red-800",
    };
    return (
      <span
        className={`px-2 py-1 rounded text-xs font-semibold ${statusColors[value] || "bg-gray-100 text-gray-800"}`}
      >
        {value === "aman"
          ? "Aman"
          : value === "waspada"
            ? "Waspada"
            : value === "krisis"
              ? "Krisis"
              : value}
      </span>
    );
  }

  if (columnKey === "rank") {
    return value;
  }

  if (
    columnKey.includes("aps") ||
    columnKey.includes("kepadatan") ||
    columnKey.includes("growth_rate") ||
    columnKey === "equity_index"
  ) {
    const numValue = Number(value);
    return Number.isFinite(numValue) ? numValue.toFixed(2) : "-";
  }

  const numValue = Number(value);
  if (Number.isFinite(numValue)) {
    return numValue.toLocaleString("id-ID");
  }

  return String(value);
}

export default function RawDataDashboard({ data = [] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortField, setSortField] = useState("rank");
  const [sortOrder, setSortOrder] = useState("asc");
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);
  const [visibleColumns, setVisibleColumns] = useState(
    Object.values(COLUMN_GROUPS).flatMap((g) => g.columns),
  );
  const [expandedGroups, setExpandedGroups] = useState(
    Object.keys(COLUMN_GROUPS).reduce(
      (acc, key) => ({ ...acc, [key]: true }),
      {},
    ),
  );

  const filteredData = useMemo(() => {
    let result = [...data];

    if (searchTerm.trim()) {
      result = result.filter((row) =>
        normalizeName(row.kabupaten || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()),
      );
    }

    if (filterStatus !== "all") {
      result = result.filter((row) => row.status === filterStatus);
    }

    return result;
  }, [data, searchTerm, filterStatus]);

  const sortedData = useMemo(() => {
    const sorted = [...filteredData].sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (
        sortField.includes("sekolah") ||
        sortField.includes("penduduk") ||
        sortField.includes("total") ||
        sortField === "rank" ||
        sortField === "jumlah_penduduk"
      ) {
        aVal = parseInt(aVal) || 0;
        bVal = parseInt(bVal) || 0;
      } else if (sortField.includes("aps") || sortField.includes("equity")) {
        aVal = parseFloat(aVal) || 0;
        bVal = parseFloat(bVal) || 0;
      }

      if (sortOrder === "asc") {
        return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      } else {
        return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
      }
    });
    return sorted;
  }, [filteredData, sortField, sortOrder]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedData.slice(start, start + itemsPerPage);
  }, [sortedData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(sortedData.length / itemsPerPage);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const toggleColumn = (column) => {
    setVisibleColumns((prev) =>
      prev.includes(column)
        ? prev.filter((c) => c !== column)
        : [...prev, column],
    );
  };

  const toggleGroup = (group) => {
    setExpandedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const downloadCSV = () => {
    const headers = visibleColumns.map((c) => COLUMN_LABELS[c] || c);
    const rows = sortedData.map((row) =>
      visibleColumns.map((col) => {
        const value = row[col];
        if (typeof value === "string" && value.includes(",")) {
          return `"${value}"`;
        }
        return value || "-";
      }),
    );

    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data-pendidikan-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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
          <h2 className="text-2xl font-bold text-slate-900 mb-4">
            Data Mentah Pendidikan
          </h2>
          <p className="text-slate-600 mb-6">
            Tampilkan dan kelola seluruh data pendidikan per wilayah dengan
            pencarian, penyaringan, dan ekspor CSV.
          </p>

          {/* Controls */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            {/* Search */}
            <div className="relative">
              <Search
                className="absolute left-3 top-3 text-slate-400"
                size={18}
              />
              <input
                type="text"
                placeholder="Cari wilayah..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Semua Status</option>
              <option value="aman">Aman</option>
              <option value="waspada">Waspada</option>
              <option value="krisis">Krisis</option>
            </select>

            {/* Items Per Page */}
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(parseInt(e.target.value));
                setCurrentPage(1);
              }}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={10}>10 baris</option>
              <option value={20}>20 baris</option>
              <option value={50}>50 baris</option>
              <option value={100}>100 baris</option>
            </select>

            {/* Download */}
            <button
              onClick={downloadCSV}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
            >
              <Download size={18} />
              Unduh CSV
            </button>
          </div>

          {/* Column Selector */}
          <div className="space-y-2">
            <details open className="group">
              <summary className="cursor-pointer font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-2 p-2 rounded hover:bg-slate-100">
                <ChevronDown
                  size={18}
                  className="group-open:rotate-180 transition"
                />
                Pilih Kolom yang Ditampilkan ({visibleColumns.length} dari{" "}
                {Object.values(COLUMN_GROUPS).flatMap((g) => g.columns).length})
              </summary>
              <div className="mt-3 space-y-2 pl-6">
                {Object.entries(COLUMN_GROUPS).map(([groupKey, group]) => (
                  <div key={groupKey} className="space-y-1">
                    <button
                      onClick={() => toggleGroup(groupKey)}
                      className="font-semibold text-sm text-slate-700 hover:text-slate-900 flex items-center gap-2"
                    >
                      {expandedGroups[groupKey] ? (
                        <ChevronUp size={16} />
                      ) : (
                        <ChevronDown size={16} />
                      )}
                      {group.label}
                    </button>
                    {expandedGroups[groupKey] && (
                      <div className="ml-4 space-y-1">
                        {group.columns.map((col) => (
                          <label
                            key={col}
                            className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded"
                          >
                            <input
                              type="checkbox"
                              checked={visibleColumns.includes(col)}
                              onChange={() => toggleColumn(col)}
                              className="w-4 h-4 rounded"
                            />
                            <span className="text-sm text-slate-600">
                              {COLUMN_LABELS[col] || col}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </details>
          </div>
        </div>

        {/* Table */}
        <div className="insight-surface overflow-hidden">
          {paginatedData.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <p>Tidak ada data yang sesuai dengan kriteria pencarian</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 border-b border-slate-200 sticky top-0">
                    <tr>
                      {visibleColumns.map((col) => (
                        <th
                          key={col}
                          className="px-4 py-3 text-left font-semibold text-slate-700"
                        >
                          <button
                            onClick={() => handleSort(col)}
                            className="flex items-center gap-2 hover:text-slate-900 transition"
                          >
                            {COLUMN_LABELS[col] || col}
                            {sortField === col &&
                              (sortOrder === "asc" ? (
                                <ChevronUp size={16} />
                              ) : (
                                <ChevronDown size={16} />
                              ))}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {paginatedData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition">
                        {visibleColumns.map((col) => (
                          <td key={col} className="px-4 py-3 text-slate-700">
                            {formatCellValue(row[col], col)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                <p className="text-sm text-slate-600">
                  Menampilkan {(currentPage - 1) * itemsPerPage + 1} hingga{" "}
                  {Math.min(currentPage * itemsPerPage, sortedData.length)} dari{" "}
                  {sortedData.length} data
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 border border-slate-300 rounded hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Prev
                  </button>
                  <span className="text-sm text-slate-600">
                    Halaman {currentPage} dari {totalPages}
                  </span>
                  <button
                    onClick={() =>
                      setCurrentPage(Math.min(totalPages, currentPage + 1))
                    }
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 border border-slate-300 rounded hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
