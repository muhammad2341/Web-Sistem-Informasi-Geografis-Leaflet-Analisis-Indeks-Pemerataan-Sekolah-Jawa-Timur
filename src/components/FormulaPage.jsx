import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calculator,
  Percent,
  Users,
  Scale,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Building2,
  CheckCircle2,
  ShieldCheck,
  BookOpen,
  BarChart2,
} from "lucide-react";

/* ──────────────────────────────────────────────────────── */
const INDICATORS = [
  {
    id: "rasio",
    label: "Rasio Ketersediaan Sekolah per Penduduk Usia Sekolah",
    color: "#0ea5e9",
    bg: "linear-gradient(135deg,#e0f2fe,#f0f9ff)",
    border: "#7dd3fc",
    iconBg: "#0ea5e9",
    icon: Scale,
    formula: "Rasio = (Σ Sekolah / Σ Penduduk Usia Sekolah) × 1.000",
    formulaProof: "Rumus ini mengikuti prinsip 'Rate per 1,000' yang baku dalam demografi. BPS RI menerapkan konstanta pengali 1.000 untuk menormalisasi angka rasio infrastruktur yang sangat kecil menjadi nilai yang mudah dibandingkan antar wilayah. Dasar hukumnya termuat dalam Permendikbud No. 32 Tahun 2018 tentang Standar Teknis Pelayanan Minimal (SPM) Pendidikan, yang mewajibkan pemerintah daerah memenuhi ketersediaan satuan pendidikan berdasarkan jumlah penduduk usia sekolah.",
    example: "Contoh Kasus:\nKabupaten X memiliki total 250 bangunan sekolah (TK, SD, SMP, SMA).\nTotal populasi anak usia sekolah di Kabupaten X adalah 50.000 jiwa.\n\nRasio = (250 / 50.000) × 1.000\nRasio = 0.005 × 1.000 = 5,0 sekolah per 1.000 anak\n\nInterpretasi: Tersedia 5 unit sekolah untuk setiap 1.000 anak usia sekolah.",
    desc: "Mengukur ketersediaan fisik fasilitas pendidikan relatif terhadap populasi anak target. Semakin tinggi rasio, semakin banyak pilihan unit sekolah yang tersedia per 1.000 anak.",
    sources: [
      {
        label: "123dok – Rasio Ketersediaan Sekolah per Penduduk Usia Sekolah (Rumus & Definisi)",
        url: "https://123dok.com/article/rasio-ketersediaan-sekolah-per-penduduk-usia-sekolah.yrwjl6vzini",
        cite: "123dok.com. Rasio Ketersediaan Sekolah per Penduduk Usia Sekolah: Rumus Perhitungan. Diakses dari 123dok.com/article/rasio-ketersediaan-sekolah-per-penduduk-usia-sekolah"
      },
      {
        label: "UN SDGs – Repository Metadata Indikator Pendidikan",
        url: "https://unstats.un.org/sdgs/metadata/",
        cite: "UN Statistics Division. (2024). SDG 4 Indicator Metadata Repository – Education indicators methodology. New York: UNSD."
      },
    ],
  },
  {
    id: "aps",
    label: "Angka Partisipasi Sekolah (APS)",
    color: "#10b981",
    bg: "linear-gradient(135deg,#d1fae5,#f0fdf4)",
    border: "#6ee7b7",
    iconBg: "#10b981",
    icon: Percent,
    formula: "APS = (Penduduk Usia X yang Bersekolah / Total Penduduk Usia X) × 100%",
    formulaProof: "Rumus ini merupakan formulasi resmi yang ditetapkan BPS RI melalui Survei Sosial Ekonomi Nasional (Susenas) dan selaras dengan standar internasional 'Age-Specific Enrolment Ratio' dari UNESCO Institute for Statistics (UIS). Untuk dashboard ini, APS dihitung sebagai rata-rata dari tiga jenjang (SD usia 7–12 thn, SMP usia 13–15 thn, SMA usia 16–18 thn) untuk mendapatkan gambaran agregat daerah.",
    example: "Contoh Bukti (Metode Susenas BPS):\nKabupaten Y memiliki 10.000 anak usia 7–12 tahun (kelompok sasaran SD).\nSebanyak 9.500 anak di antaranya berstatus aktif bersekolah.\n\nAPS SD = (9.500 / 10.000) × 100% = 95,0%\n\nJika: APS SD = 95%, APS SMP = 88%, APS SMA = 78%\nMaka APS Agregat Wilayah = (95 + 88 + 78) / 3 = 87,0%",
    desc: "Persentase penduduk kelompok usia sekolah yang masih aktif bersekolah. Mencerminkan kemampuan riil daya serap pendidikan di suatu wilayah.",
    sources: [
      {
        label: "UNESCO UIS – Glossary: Net Enrolment Rate (Rumus Resmi APS)",
        url: "https://databrowser.uis.unesco.org/glossary",
        cite: "UNESCO UIS. (2024). Glossary Term: Net Enrolment Rate (NER) / Age-Specific Enrolment Ratio – Formula & Definition. Montreal: UNESCO-UIS."
      },
      {
        label: "UN SDG 4 – Official Metadata Repository (Indikator 4.1)",
        url: "https://unstats.un.org/sdgs/metadata/",
        cite: "UNSD. (2024). Metadata for SDG Indicator 4.1.2: Completion rate (primary, lower secondary, upper secondary). New York: UN DESA."
      },
    ],
  },
  {
    id: "jumlah",
    label: "Jumlah Sekolah (Total)",
    color: "#8b5cf6",
    bg: "linear-gradient(135deg,#f5f3ff,#ede9fe)",
    border: "#c4b5fd",
    iconBg: "#8b5cf6",
    icon: Building2,
    formula: "Total Sekolah = Σ TK + Σ SD + Σ SMP + Σ SMA/SMK",
    formulaProof: "Berdasarkan pedoman Data Pokok Pendidikan (Dapodik) Kemendikbudristek, total satuan pendidikan per daerah dihitung dengan penjumlahan absolut seluruh unit sekolah aktif yang terdaftar di sistem Dapodik. Cakupan satuan pendidikan mencakup: PAUD/TK, SD/Sederajat, SMP/Sederajat, dan SMA/SMK/Sederajat sesuai Pasal 1 UU No. 20 Tahun 2003 tentang Sistem Pendidikan Nasional.",
    example: "Contoh Perhitungan:\nBerdasarkan data Dapodik Kemendikbudristek Tahun Pelajaran 2023/2024,\nKota Z memiliki unit sekolah aktif sebagai berikut:\n• 40 unit TK/PAUD\n• 150 unit SD/Sederajat\n• 50 unit SMP/Sederajat\n• 30 unit SMA/SMK/Sederajat\n\nTotal = 40 + 150 + 50 + 30 = 270 unit sekolah aktif",
    desc: "Total keseluruhan infrastruktur fisik satuan pendidikan dari semua jenjang (TK hingga SMA/SMK) yang terdaftar aktif di Dapodik dan dapat melayani masyarakat sekitar.",
    sources: [
      {
        label: "UNESCO UIS – Education Data Browser (Cari: 'Number of schools')",
        url: "https://databrowser.uis.unesco.org/",
        cite: "UNESCO UIS. (2024). UIS Data Browser – Education Statistics: Number of schools by level and country. Montreal: UNESCO-UIS."
      },
    ],
  },
];

/* ──────────────────────────────────────────────────────── */
function SourceBadge({ label, url, cite }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          padding: "3px 8px",
          borderRadius: 6,
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          fontSize: 11,
          color: "#2563eb",
          fontWeight: 600,
          textDecoration: "none",
          transition: "all 0.2s",
          marginBottom: 4,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "#eff6ff"; e.currentTarget.style.borderColor = "#93c5fd"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "#f8fafc"; e.currentTarget.style.borderColor = "#e2e8f0"; }}
      >
        <ExternalLink size={10} />
        {label}
      </a>
      {cite && (
        <p style={{
          margin: "2px 0 0 2px",
          fontSize: 10,
          color: "#64748b",
          lineHeight: 1.5,
          fontStyle: "italic",
        }}>
          {cite}
        </p>
      )}
    </div>
  );
}

function IndicatorCard({ ind, index }) {
  const [open, setOpen] = useState(false);
  const Icon = ind.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 * index, duration: 0.4 }}
      style={{
        borderRadius: 20,
        overflow: "hidden",
        border: `1.5px solid ${ind.border}`,
        background: "#ffffff",
        boxShadow: "0 4px 24px rgba(15,23,42,0.06)",
      }}
    >
      {/* Colored top bar */}
      <div style={{ height: 5, background: `linear-gradient(to right,${ind.color},${ind.iconBg}88)` }} />

      <div style={{ padding: "20px 20px 16px" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 14, flexShrink: 0,
              background: ind.bg, border: `1px solid ${ind.border}`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon size={20} color={ind.color} strokeWidth={2} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: ind.color, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Metrik {index + 1}
              </p>
              <h4 style={{ margin: "2px 0 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                {ind.label}
              </h4>
            </div>
          </div>
        </div>

        {/* Formula code */}
        <div style={{
          padding: "8px 12px",
          borderRadius: 10,
          background: "#0f172a",
          fontFamily: "'Fira Code','Courier New',monospace",
          fontSize: 12,
          color: "#7dd3fc",
          marginBottom: 12,
          letterSpacing: "0.01em",
        }}>
          {ind.formula}
        </div>

        {/* Description */}
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: "#475569" }}>
          {ind.desc}
        </p>

        {/* Expand toggle */}
        <button
          onClick={() => setOpen(!open)}
          style={{
            marginTop: 12,
            display: "flex",
            alignItems: "center",
            gap: 5,
            padding: "6px 12px",
            borderRadius: 8,
            border: `1px solid ${ind.border}`,
            background: "transparent",
            color: ind.color,
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          {open ? "Sembunyikan" : "Lihat Alasan & Sumber"}
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              style={{ overflow: "hidden" }}
            >
              <div style={{ paddingTop: 12 }}>
                {/* Proof of formula */}
                <div style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: ind.bg,
                  border: `1px solid ${ind.border}`,
                  marginBottom: 10,
                  display: "flex",
                  gap: 8,
                  alignItems: "flex-start",
                }}>
                  <CheckCircle2 size={14} color={ind.color} style={{ marginTop: 1, flexShrink: 0 }} />
                  <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: "#374151" }}>
                    <strong>Asal Usul Rumus:</strong> {ind.formulaProof}
                  </p>
                </div>

                {/* Example of Calculation */}
                <div style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "#f1f5f9",
                  border: "1px solid #e2e8f0",
                  marginBottom: 10,
                  display: "flex",
                  gap: 8,
                  alignItems: "flex-start",
                }}>
                  <Calculator size={14} color="#475569" style={{ marginTop: 1, flexShrink: 0 }} />
                  <div style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: "#334155", whiteSpace: "pre-wrap", fontFamily: "'Inter', sans-serif" }}>
                    {ind.example}
                  </div>
                </div>

                {/* Sources */}
                <div>
                  <p style={{ margin: "0 0 8px", fontSize: 10, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                    Daftar Referensi
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    {ind.sources.map((s) => (
                      <SourceBadge key={s.label} label={s.label} url={s.url} cite={s.cite} />
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/* ──────────────────────────────────────────────────────── */
export default function FormulaPage() {
  return (
    <div style={{ height: "100%", overflowY: "auto", background: "#f8fafc" }}>
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "28px 20px 48px" }}>

        {/* ── HERO ── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{
            borderRadius: 24,
            overflow: "hidden",
            marginBottom: 28,
            position: "relative",
            background: "linear-gradient(135deg,#1e3a5f 0%,#1d4ed8 45%,#0891b2 100%)",
            padding: "36px 36px 32px",
            boxShadow: "0 20px 48px rgba(29,78,216,0.22)",
          }}
        >
          {/* Background decorative circles */}
          <div style={{ position: "absolute", top: -40, right: -40, width: 200, height: 200, borderRadius: "50%", background: "rgba(255,255,255,0.05)", pointerEvents: "none" }} />
          <div style={{ position: "absolute", bottom: -30, right: 80, width: 120, height: 120, borderRadius: "50%", background: "rgba(255,255,255,0.07)", pointerEvents: "none" }} />

          <div style={{ position: "relative" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
              <div style={{
                width: 52, height: 52, borderRadius: 16,
                background: "rgba(255,255,255,0.18)",
                border: "1px solid rgba(255,255,255,0.25)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Calculator size={26} color="#ffffff" strokeWidth={2} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.7)", textTransform: "uppercase", letterSpacing: "0.12em" }}>
                  Metrik Analisis
                </p>
                <h1 style={{ margin: "2px 0 0", fontSize: 24, fontWeight: 900, color: "#ffffff", lineHeight: 1.1 }}>
                  Rumus & Indikator Pendidikan
                </h1>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.8, color: "rgba(255,255,255,0.82)", maxWidth: 600 }}>
              Peta dan dashboard pada aplikasi ini menggunakan tiga metrik utama untuk memvisualisasikan persebaran fasilitas pendidikan per kabupaten/kota di wilayah Jawa Timur.
            </p>
            <div style={{ marginTop: 16, display: "flex", flexWrap: "wrap", gap: 8 }}>
              {[
                { label: "Data Tahun 2024", icon: ShieldCheck },
                { label: "Sumber BPS", icon: BookOpen },
                { label: "Data Kemendikbud", icon: BarChart2 },
              ].map(({ label, icon: Icon }) => (
                <span key={label} style={{
                  display: "inline-flex", alignItems: "center", gap: 5,
                  padding: "5px 11px", borderRadius: 999,
                  background: "rgba(255,255,255,0.15)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  fontSize: 11, fontWeight: 700, color: "#ffffff",
                }}>
                  <Icon size={11} />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </motion.div>

        {/* ── INDICATORS GRID ── */}
        <motion.h2
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          style={{ margin: "0 0 16px 4px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}
        >
          📊 Daftar Metrik Interaktif
        </motion.h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(380px,1fr))", gap: 16, marginBottom: 28 }}>
          {INDICATORS.map((ind, i) => (
            <IndicatorCard key={ind.id} ind={ind} index={i} />
          ))}
        </div>

        <div style={{ height: 32 }} />
      </div>
    </div>
  );
}
