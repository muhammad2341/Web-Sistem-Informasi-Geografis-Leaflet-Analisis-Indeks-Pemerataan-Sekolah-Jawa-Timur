const SCHOOL_AGE_KEYS = [
  "penduduk_tk",
  "penduduk_sd",
  "penduduk_smp",
  "penduduk_sma",
];
const SCHOOL_KEYS = [
  "sekolah_tk",
  "sekolah_sd",
  "sekolah_smp",
  "sekolah_sma_smk",
];
const APS_KEYS = ["aps_sd", "aps_smp", "aps_sma_smk"];

function toNumber(value) {
  if (typeof value === "string") {
    const normalized = value
      .trim()
      .replace(/\u00a0/g, "")
      .replace(/\s+/g, "");

    if (!normalized) return 0;

    if (normalized.includes(",") && normalized.includes(".")) {
      const compact = normalized.replace(/,/g, "");
      const next = Number(compact);
      return Number.isFinite(next) ? next : 0;
    }

    if (normalized.includes(",") && !normalized.includes(".")) {
      const next = Number(normalized.replace(/,/g, "."));
      return Number.isFinite(next) ? next : 0;
    }

    const stripped = normalized.replace(/[^0-9.-]/g, "");
    const next = Number(stripped);
    return Number.isFinite(next) ? next : 0;
  }

  const next = Number(value);
  return Number.isFinite(next) ? next : 0;
}

function safeDivide(num, den, scale = 1) {
  const dividend = Number(num);
  const divisor = Number(den);
  if (!Number.isFinite(dividend) || !Number.isFinite(divisor) || divisor <= 0) {
    return Number.NaN;
  }
  return (dividend / divisor) * scale;
}

function normalizeStatus(status) {
  if (typeof status !== "string") return "";
  const clean = status.trim().toLowerCase();
  if (clean === "aman" || clean === "waspada" || clean === "krisis") {
    return clean;
  }
  return "";
}

function extractSourceStatus(row) {
  if (!row || typeof row !== "object") return "";

  const candidates = [
    row.status,
    row.equity_status,
    row.status_wilayah,
    row.status_pemerataan,
    row.status_ekuitas,
    row.equityStatus,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeStatus(candidate);
    if (normalized) return normalized;
  }

  return "";
}

export function normalizeName(value) {
  if (typeof value !== "string") return value;
  const clean = value.trim().toLowerCase().replace(/\s+/g, " ");
  const kabupaten = clean.replace(/^kab\./, "kabupaten ");
  const kota = kabupaten.replace(/^kt\./, "kota ");
  const matched = kota.match(/^(kabupaten|kota)\s+(.*)$/);
  if (matched) {
    const kind = matched[1];
    const name = (matched[2] || "").trim();
    return `${kind} ${name}`.trim();
  }
  return `kabupaten ${kota.trim()}`.trim();
}

export function stripKind(value) {
  if (typeof value !== "string") return value;
  return value.replace(/^(kabupaten|kota)\s+/, "").trim();
}

export function computeRowMetrics(row) {
  const totalSchools =
    toNumber(row?.total_sekolah) ||
    SCHOOL_KEYS.reduce((sum, key) => sum + toNumber(row?.[key]), 0);

  const totalSchoolAgePopulation =
    SCHOOL_AGE_KEYS.reduce((sum, key) => sum + toNumber(row?.[key]), 0) ||
    toNumber(row?.jumlah_penduduk);

  const schoolRatios = {
    total: safeDivide(totalSchools, totalSchoolAgePopulation, 1000),
    tk: safeDivide(row?.sekolah_tk, row?.penduduk_tk, 1000),
    sd: safeDivide(row?.sekolah_sd, row?.penduduk_sd, 1000),
    smp: safeDivide(row?.sekolah_smp, row?.penduduk_smp, 1000),
    sma: safeDivide(row?.sekolah_sma_smk, row?.penduduk_sma, 1000),
  };

  const apsValues = APS_KEYS.map((key) => toNumber(row?.[key])).filter(
    (value) => Number.isFinite(value) && value > 0,
  );
  const apsAverage = apsValues.length
    ? apsValues.reduce((sum, value) => sum + value, 0) / apsValues.length
    : Number.NaN;

  const kepadatan = toNumber(row?.kepadatan);
  const growthRate = toNumber(row?.growth_rate);
  const jumlahPenduduk = toNumber(row?.jumlah_penduduk);

  const weightedParts = [];
  if (Number.isFinite(schoolRatios.total)) {
    weightedParts.push({ weight: 0.4, value: schoolRatios.total });
  }
  if (Number.isFinite(apsAverage)) {
    weightedParts.push({ weight: 0.3, value: apsAverage });
  }
  if (Number.isFinite(growthRate)) {
    weightedParts.push({ weight: 0.2, value: growthRate });
  }
  if (Number.isFinite(kepadatan)) {
    weightedParts.push({ weight: -0.1, value: kepadatan });
  }

  const weightSum = weightedParts.reduce(
    (sum, part) => sum + Math.abs(part.weight),
    0,
  );
  const weightedValue = weightedParts.reduce(
    (sum, part) => sum + part.weight * part.value,
    0,
  );
  const equityRaw = weightSum > 0 ? weightedValue / weightSum : Number.NaN;

  return {
    totalSchools,
    totalSchoolAgePopulation,
    schoolRatios,
    apsAverage,
    kepadatan,
    growthRate,
    jumlahPenduduk,
    equityRaw,
  };
}

export function createMetricCatalog(level = "all", mode = "equity") {
  const base = {
    school_count: [
      { key: "total_sekolah", label: "Total sekolah", unit: "unit" },
      { key: "sekolah_tk", label: "Sekolah TK", unit: "unit" },
      { key: "sekolah_sd", label: "Sekolah SD", unit: "unit" },
      { key: "sekolah_smp", label: "Sekolah SMP", unit: "unit" },
      { key: "sekolah_sma_smk", label: "Sekolah SMA/SMK", unit: "unit" },
    ],
    school_ratio: [
      {
        key: "sekolah_per_1000_total",
        label: "Rasio sekolah total",
        unit: "/1000 anak",
      },
      {
        key: "sekolah_tk_per_1000",
        label: "Rasio sekolah TK",
        unit: "/1000 anak",
      },
      {
        key: "sekolah_sd_per_1000",
        label: "Rasio sekolah SD",
        unit: "/1000 anak",
      },
      {
        key: "sekolah_smp_per_1000",
        label: "Rasio sekolah SMP",
        unit: "/1000 anak",
      },
      {
        key: "sekolah_sma_per_1000",
        label: "Rasio sekolah SMA/SMK",
        unit: "/1000 anak",
      },
    ],
    aps: [
      { key: "aps_sd", label: "APS SD", unit: "%" },
      { key: "aps_smp", label: "APS SMP", unit: "%" },
      { key: "aps_sma_smk", label: "APS SMA/SMK", unit: "%" },
    ],
    equity: [{ key: "equity_index", label: "Indeks pemerataan", unit: "/100" }],
  };

  if (mode === "school_count" && level !== "all") {
    return base.school_count.filter((metric) => metric.key.includes(level));
  }

  if (mode === "school_ratio" && level !== "all") {
    return base.school_ratio.filter((metric) => metric.key.includes(level));
  }

  return base[mode] || base.equity;
}

export function getMetricValue(row, metricKey) {
  const metrics = computeRowMetrics(row);

  switch (metricKey) {
    case "total_sekolah":
      return metrics.totalSchools;
    case "sekolah_tk":
      return toNumber(row?.sekolah_tk);
    case "sekolah_sd":
      return toNumber(row?.sekolah_sd);
    case "sekolah_smp":
      return toNumber(row?.sekolah_smp);
    case "sekolah_sma_smk":
      return toNumber(row?.sekolah_sma_smk);
    case "sekolah_per_1000_total":
      return metrics.schoolRatios.total;
    case "sekolah_tk_per_1000":
      return metrics.schoolRatios.tk;
    case "sekolah_sd_per_1000":
      return metrics.schoolRatios.sd;
    case "sekolah_smp_per_1000":
      return metrics.schoolRatios.smp;
    case "sekolah_sma_per_1000":
      return metrics.schoolRatios.sma;
    case "aps_sd":
    case "aps_smp":
    case "aps_sma_smk":
    case "jumlah_penduduk":
    case "kepadatan":
    case "growth_rate":
      return toNumber(row?.[metricKey]);
    case "aps_average":
      return metrics.apsAverage;
    case "equity_index":
      return toNumber(row?.equity_index ?? metrics.equityRaw);
    default:
      return toNumber(row?.[metricKey]);
  }
}

/* ──────────────────────────────────────────────────────────
 * Merge rows: Kota X + Kabupaten X → satu baris gabungan
 * sehingga tidak ada ambiguitas di tampilan & peta
 * ────────────────────────────────────────────────────────── */
const SUM_FIELDS = [
  "sekolah_tk", "sekolah_sd", "sekolah_smp", "sekolah_sma_smk",
  "total_sekolah", "penduduk_tk", "penduduk_sd", "penduduk_smp",
  "penduduk_sma", "jumlah_penduduk",
];
const AVG_FIELDS = ["aps_sd", "aps_smp", "aps_sma_smk", "kepadatan", "growth_rate"];

function capitalize(str) {
  return String(str)
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function mergeKotaKabupaten(rows) {
  const groups = {};

  for (const row of rows) {
    const name = String(row.kabupaten || "").trim().toLowerCase().replace(/\s+/g, " ");
    const kotaMatch = name.match(/^kota\s+(.+)$/);
    const kabMatch = name.match(/^kab(?:upaten)?\s+(.+)$/);
    const bare = (kotaMatch?.[1] || kabMatch?.[1] || name).trim();

    if (!groups[bare]) groups[bare] = { kota: null, kab: null };
    if (kotaMatch) groups[bare].kota = row;
    else groups[bare].kab = row;
  }

  const result = [];
  for (const [bare, group] of Object.entries(groups)) {
    if (group.kota && group.kab) {
      // Merge: buat baris gabungan berdasarkan kab sebagai base
      const merged = { ...group.kab };

      // Nama tampilan: nama tanpa prefix kab/kota
      merged.kabupaten = capitalize(bare);

      // Jumlahkan kolom yang bisa dijumlah
      for (const f of SUM_FIELDS) {
        merged[f] = toNumber(group.kota[f]) + toNumber(group.kab[f]);
      }

      // Rata-rata kolom yang harus dirata-rata
      for (const f of AVG_FIELDS) {
        const vals = [toNumber(group.kota[f]), toNumber(group.kab[f])].filter(
          (v) => Number.isFinite(v) && v > 0,
        );
        merged[f] = vals.length
          ? vals.reduce((s, v) => s + v, 0) / vals.length
          : 0;
      }

      // Tandai sebagai merged
      merged._merged = true;
      merged._bare = bare;
      merged._mergedFrom = [group.kota.kabupaten, group.kab.kabupaten];

      result.push(merged);
    } else {
      // Tidak ada pasangan – masukkan apa adanya
      result.push(group.kota || group.kab);
    }
  }

  return result;
}

export function buildAnalytics(rows) {
  // Gabungkan pasangan kota+kabupaten menjadi satu baris wilayah
  const mergedInput = mergeKotaKabupaten(rows);

  const enriched = mergedInput.map((row) => {
    const base = computeRowMetrics(row);
    return {
      ...row,
      ...base,
      equity_index: base.equityRaw,
      kabupaten_key: normalizeName(row?.kabupaten) || String(row?.id),
    };
  });

  const rawValues = enriched
    .map((row) => row.equity_index)
    .filter((value) => Number.isFinite(value));

  const min = rawValues.length ? Math.min(...rawValues) : 0;
  const max = rawValues.length ? Math.max(...rawValues) : 0;
  const range = max - min || 1;

  const scored = enriched.map((row) => {
    const normalizedIndex = Math.max(
      0,
      Math.min(100, ((row.equity_index - min) / range) * 100),
    );
    const sourceStatus = extractSourceStatus(row);
    const status = sourceStatus || classifyStatus(normalizedIndex);
    const rank = 0;
    return {
      ...row,
      source_status: sourceStatus,
      equity_index_raw: row.equity_index,
      equity_index: normalizedIndex,
      status,
      rank,
    };
  });

  const ranked = [...scored]
    .sort((a, b) => b.equity_index - a.equity_index)
    .map((row, index) => ({ ...row, rank: index + 1 }));

  const totalSchools = scored.reduce(
    (sum, row) => sum + (row.totalSchools || 0),
    0,
  );
  const avgAps = (() => {
    const values = scored
      .map((row) => row.apsAverage)
      .filter((value) => Number.isFinite(value));
    return values.length
      ? values.reduce((sum, value) => sum + value, 0) / values.length
      : Number.NaN;
  })();
  const avgRatio = (() => {
    const values = scored
      .map((row) => row.schoolRatios.total)
      .filter((value) => Number.isFinite(value));
    return values.length
      ? values.reduce((sum, value) => sum + value, 0) / values.length
      : Number.NaN;
  })();

  const crisisCount = scored.filter((row) => row.status === "krisis").length;
  const best = ranked[0] || null;
  const worst = ranked[ranked.length - 1] || null;

  return {
    rows: ranked,
    totalSchools,
    avgAps,
    avgRatio,
    crisisCount,
    best,
    worst,
    minIndex: min,
    maxIndex: max,
    provinceAvgIndex: ranked.length
      ? ranked.reduce((sum, row) => sum + row.equity_index, 0) / ranked.length
      : Number.NaN,
  };
}

export function classifyStatus(index) {
  if (!Number.isFinite(index)) return "unknown";
  if (index >= 80) return "aman";
  if (index >= 60) return "waspada";
  return "krisis";
}

export function getStatusLabel(status) {
  if (status === "aman") return "Aman";
  if (status === "waspada") return "Waspada";
  if (status === "krisis") return "Krisis";
  return "Tidak diketahui";
}

export function getInsight(row, provinceAvgRatio) {
  if (!row) return "";

  const gapRatio =
    Number.isFinite(row.schoolRatios.total) && Number.isFinite(provinceAvgRatio)
      ? row.schoolRatios.total - provinceAvgRatio
      : Number.NaN;

  const densityPhrase =
    row.kepadatan >= 80
      ? "kepadatan penduduk tinggi"
      : row.kepadatan >= 50
        ? "kepadatan penduduk sedang"
        : "kepadatan penduduk relatif rendah";
  const ratioPhrase = Number.isFinite(gapRatio)
    ? gapRatio < 0
      ? "rasio sekolah masih di bawah rata-rata provinsi"
      : "rasio sekolah sudah di atas rata-rata provinsi"
    : "rasio sekolah belum dapat dibandingkan";

  const apsPhrase = Number.isFinite(row.apsAverage)
    ? row.apsAverage >= 95
      ? "APS sudah sangat baik"
      : row.apsAverage >= 85
        ? "APS cukup baik namun masih perlu dorongan"
        : "APS masih tertinggal dan perlu intervensi"
    : "APS belum tersedia penuh";

  return `${densityPhrase} namun ${ratioPhrase}. ${apsPhrase}.`;
}

export function getGapAgainstAverage(row, provinceAvgRatio) {
  if (
    !row ||
    !Number.isFinite(row.schoolRatios.total) ||
    !Number.isFinite(provinceAvgRatio)
  ) {
    return Number.NaN;
  }
  return row.schoolRatios.total - provinceAvgRatio;
}

export function getPopulationSchoolAge(row) {
  return ["penduduk_tk", "penduduk_sd", "penduduk_smp", "penduduk_sma"].reduce(
    (sum, key) => sum + toNumber(row?.[key]),
    0,
  );
}

export function formatNumber(value, digits = 2) {
  if (!Number.isFinite(value)) return "N/A";
  return value.toFixed(digits);
}
