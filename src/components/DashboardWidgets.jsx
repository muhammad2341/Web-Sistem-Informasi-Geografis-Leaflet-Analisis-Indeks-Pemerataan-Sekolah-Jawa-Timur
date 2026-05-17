import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Filter,
  Info,
  Layers3,
  MapPinned,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  School,
  Search,
  ShieldCheck,
  Sparkles,
  HelpCircle,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";

function getStatusLabel(status) {
  if (status === "aman") return "Aman";
  if (status === "waspada") return "Waspada";
  if (status === "krisis") return "Krisis";
  return "Tidak diketahui";
}

export function SidebarSection({ title, subtitle, children, action }) {
  return (
    <section className="sidebar-section">
      <div className="sidebar-section-head">
        <div>
          <h4>{title}</h4>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  note,
  icon: Icon,
  tone = "accent",
  trend,
}) {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ duration: 0.18 }}
      className={`stat-card stat-card-${tone}`}
    >
      <div className="stat-card-icon">{Icon ? <Icon size={18} /> : null}</div>
      <div className="stat-card-body">
        <div className="stat-card-label">{label}</div>
        <div className="stat-card-value">{value}</div>
        {note ? <div className="stat-card-note">{note}</div> : null}
      </div>
      {trend ? (
        <div className="stat-card-trend">
          {trend > 0 ? (
            <ArrowUpRight size={14} />
          ) : (
            <ArrowDownRight size={14} />
          )}
          <span>{Math.abs(trend).toFixed(2)}%</span>
        </div>
      ) : null}
    </motion.div>
  );
}

export function StatusBadge({ status }) {
  const label =
    status === "aman"
      ? "Aman"
      : status === "waspada"
        ? "Waspada"
        : status === "krisis"
          ? "Krisis"
          : "Tidak diketahui";
  return (
    <span className={`status-badge status-${status || "unknown"}`}>
      {label}
    </span>
  );
}

export function ProgressIndicator({ value = 0, label }) {
  const safeValue = Number.isFinite(value)
    ? Math.max(0, Math.min(100, value))
    : 0;
  return (
    <div className="progress-indicator">
      <div className="progress-indicator-head">
        <span>{label}</span>
        <strong>{safeValue.toFixed(0)}%</strong>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${safeValue}%` }} />
      </div>
    </div>
  );
}

export function FormulaAccordion({ title, items }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="formula-accordion">
      <div className="formula-accordion-head">
        <HelpCircle size={16} />
        <strong>{title}</strong>
      </div>
      <div className="formula-accordion-list">
        {(items || []).map((item, index) => {
          const isOpen = openIndex === index;
          return (
            <div
              key={item.title}
              className={`formula-accordion-item ${isOpen ? "open" : ""}`}
            >
              <button
                type="button"
                className="formula-accordion-trigger"
                onClick={() => setOpenIndex(isOpen ? -1 : index)}
              >
                <span>{item.title}</span>
                <ChevronDown size={14} />
              </button>
              <motion.div
                initial={false}
                animate={{
                  height: isOpen ? "auto" : 0,
                  opacity: isOpen ? 1 : 0,
                }}
                transition={{ duration: 0.22 }}
                className="formula-accordion-body"
              >
                <div className="formula-accordion-content">
                  {item.description ? <p>{item.description}</p> : null}
                  {item.formula ? <code>{item.formula}</code> : null}
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function InfoCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "accent",
}) {
  return (
    <div className={`info-card info-card-${accent}`}>
      <div className="info-card-icon">{Icon ? <Icon size={18} /> : null}</div>
      <div>
        <div className="info-card-title">{title}</div>
        <div className="info-card-value">{value}</div>
        {subtitle ? <div className="info-card-subtitle">{subtitle}</div> : null}
      </div>
    </div>
  );
}

export function RankingList({
  title,
  items,
  variant = "best",
  onSelect,
  activeKey,
}) {
  const sortedItems = [...(items || [])];
  if (variant === "worst") sortedItems.reverse();

  return (
    <div className="ranking-list">
      <div className="ranking-list-head">
        <h5>{title}</h5>
        {variant === "best" ? (
          <ChevronUp size={16} />
        ) : (
          <ChevronDown size={16} />
        )}
      </div>
      <div className="ranking-list-items">
        {sortedItems.slice(0, 5).map((item, index) => (
          <button
            key={item.kabupaten_key || item.kabupaten || index}
            type="button"
            className={`ranking-item ${activeKey === item.kabupaten_key ? "active" : ""}`}
            onClick={() => onSelect && onSelect(item)}
          >
            <div className="ranking-item-left">
              <span className="ranking-position">
                {variant === "best" ? index + 1 : sortedItems.length - index}
              </span>
              <div>
                <div className="ranking-name">
                  {item.kabupaten || item.name}
                </div>
                <div className="ranking-meta">
                  Index {Number(item.equity_index || 0).toFixed(1)} •{" "}
                  {getStatusLabel(item.status)}
                </div>
              </div>
            </div>
            <div className={`ranking-score ranking-score-${item.status}`}>
              {Number(item.equity_index || 0).toFixed(1)}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function HeaderBadge() {
  return (
    <div className="app-brand-badge">
      <Sparkles size={14} />
      <span>Government Analytics Dashboard</span>
    </div>
  );
}

export const WidgetIcons = {
  School,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  BarChart3,
  Filter,
  MapPinned,
  Search,
  Layers3,
  Info,
  Activity,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  ChevronUp,
  ChevronDown,
};
