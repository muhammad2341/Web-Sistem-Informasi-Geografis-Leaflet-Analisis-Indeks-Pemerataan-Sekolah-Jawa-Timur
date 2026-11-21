import React, { useEffect, useMemo, useState, useRef } from "react";
import { GeoJSON, MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import FloatingInfoPopup from "./FloatingInfoPopup";
import HoverInfoPopup from "./HoverInfoPopup";
import { normalizeName } from "../utils/educationAnalytics";

const STATUS_FILL = {
  aman: "#16a34a",
  waspada: "#eab308",
  krisis: "#dc2626",
  unknown: "#cbd5e1",
};

const STATUS_FILL_MUTE = {
  aman: "#dcfce7",
  waspada: "#fef9c3",
  krisis: "#fee2e2",
  unknown: "#e2e8f0",
};

// const METRIC_SCALE = chroma.scale(["#dc2626", "#f59e0b", "#16a34a"]);

function stripKind(value) {
  if (typeof value !== "string") return value;
  return value.replace(/^(kabupaten|kota)\s+/, "").trim();
}

function getFeatureName(feature) {
  return (
    feature.properties &&
    (feature.properties.NAME_2 ||
      feature.properties.NAME ||
      feature.properties.NAME_1 ||
      feature.properties.KABKOTA ||
      feature.properties.ADMIN2_NAME)
  );
}

function getFeatureId(feature) {
  const p = feature.properties || {};
  const name =
    p.NAME_2 ||
    p.KABKOT_ID ||
    p.id ||
    p.KABKOTA ||
    p.NAME ||
    p.CD_CODE ||
    p.ADMIN2 ||
    p.ADM2_CODE ||
    getFeatureName(feature);

  const typeText = String(p.TYPE_2 || p.ENGTYPE_2 || "").toLowerCase();
  const kind =
    typeText.includes("kota") || typeText.includes("city")
      ? "kota"
      : "kabupaten";

  const cleanName = String(name || "")
    .replace(/^(kab\.?|kabupaten|kt\.?|kota)\s*/i, "")
    .trim();

  return normalizeName(cleanName ? `${kind} ${cleanName}` : cleanName);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getPopupPosition(map, latlng) {
  const point = map.latLngToContainerPoint(latlng);
  const size = map.getSize();
  const x = clamp(point.x, 110, Math.max(110, size.x - 110));
  const y = clamp(point.y, 36, Math.max(36, size.y - 36));
  return { x, y };
}

function MapPolygons({
  geo,
  selected,
  setSelected,
  active,
  setActive,
  statusFilter,
  metric,
  metricIndex,
  onHoverChange,
  onActiveCenterChange,
  onMapReady,
}) {
  const map = useMap();

  useEffect(() => {
    onMapReady?.(map);
  }, [map, onMapReady]);

  useEffect(() => {
    if (!geo?.features?.length) return;

    const bounds = L.geoJSON(geo).getBounds();
    if (!bounds.isValid()) return;

    const paddedBounds = bounds.pad(0.12);
    map.setMaxBounds(paddedBounds);
    map.setMinZoom(7);
    map.setMaxZoom(11);
  }, [geo, map]);

  const getValueByFeatureId = useMemo(() => {
    return (featureId) => {
      const direct = metricIndex.byId[featureId];
      if (direct) return direct;

      const kind = String(featureId).startsWith("kota ") ? "kota" : "kabupaten";
      const bare = stripKind(String(featureId));
      const pair = metricIndex.byBare?.[bare];
      return pair?.[kind] || pair?.kabupaten || pair?.kota || null;
    };
  }, [metricIndex.byBare, metricIndex.byId]);

  const colorFn = useMemo(() => {
    return (status, isFilteredMatch) => {
      const normalizedStatus =
        status === "aman" || status === "waspada" || status === "krisis"
          ? status
          : "unknown";

      const fillColor = STATUS_FILL[normalizedStatus] || STATUS_FILL.unknown;

      if (statusFilter !== "all" && !isFilteredMatch) {
        return fillColor;
      }

      return fillColor;
    };
  }, [statusFilter]);
  function style(feature) {
    const id = getFeatureId(feature);
    const item = getValueByFeatureId(id);
    const rowKey = item?.row?.kabupaten_key;
    const isSelected = selected.includes(String(id));
    const isActive = active === rowKey;
    const status = item?.status || "unknown";
    const passFilter = statusFilter === "all" || statusFilter === status;
    const fillColor = colorFn(status, passFilter);

    return {
      fillColor,
      weight: isActive ? 3 : isSelected ? 2 : 1,
      color: isActive || isSelected ? "#0b7285" : "rgba(12, 29, 43, 0.55)",
      fillOpacity: isActive ? 0.96 : passFilter ? 0.78 : 0.28,
      dashArray: isActive || isSelected ? "" : "3",
    };
  }

  const layersRef = useRef({});

  useEffect(() => {
    if (active && layersRef.current[active] && onActiveCenterChange) {
      const layer = layersRef.current[active];
      if (layer.getBounds) {
        const center = layer.getBounds().getCenter();
        const pt = map.latLngToContainerPoint(center);
        onActiveCenterChange({ x: pt.x, y: pt.y });
      }
    } else if (!active && onActiveCenterChange) {
      onActiveCenterChange(null);
    }
  }, [active, map, onActiveCenterChange, geo]);

  function onEachFeature(feature, layer) {
    const id = getFeatureId(feature);
    const item = getValueByFeatureId(id);
    const rowKey = item?.row?.kabupaten_key;

    if (rowKey) {
      layersRef.current[rowKey] = layer;
    }

    layer.on({
      mouseover: (event) => {
        if (!id) return;
        if (item?.row) {
          onHoverChange?.({
            row: item.row,
            position: getPopupPosition(map, event.latlng),
          });
        }
        layer.setStyle({ weight: 3, fillOpacity: 0.95 });
      },
      mousemove: (event) => {
        if (!item?.row) return;
        onHoverChange?.({
          row: item.row,
          position: getPopupPosition(map, event.latlng),
        });
      },
      mouseout: () => {
        onHoverChange?.(null);
        const currentStatus = item?.status || "unknown";
        const passFilter =
          statusFilter === "all" || statusFilter === currentStatus;
        const isSelected = selected.includes(String(id));
        const isActive = active === rowKey;

        layer.setStyle({
          weight: isActive ? 3 : isSelected ? 2 : 1,
          fillOpacity: isActive
            ? 0.96
            : passFilter
              ? isSelected
                ? 0.9
                : 0.78
              : 0.28,
          fillColor: colorFn(currentStatus, passFilter),
        });
      },
      click: (event) => {
        if (!id || !item?.row) return;
        setActive && setActive(rowKey);

        const next = new Set(selected);
        if (next.has(String(id))) {
          next.delete(String(id));
        } else {
          if (next.size >= 5) return;
          next.add(String(id));
        }
        setSelected(Array.from(next));
      },
    });
  }

  const geoKey = `geo-${Object.keys(metricIndex.byId).length}-${metric?.key}-${statusFilter}`;

  return (
    <GeoJSON
      key={geoKey}
      data={geo}
      style={style}
      onEachFeature={onEachFeature}
    />
  );
}

export default function MapView({
  selected,
  setSelected,
  active,
  setActive,
  statusFilter,
  metric,
  metricIndex,
  rows,
  provinceAvgRatio,
}) {
  const [geo, setGeo] = useState(null);
  const [hoverState, setHoverState] = useState(null);
  const [activeCenter, setActiveCenter] = useState(null);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}geojson/IDN_adm_2_kabkota.json`)
      .then((response) => response.json())
      .then((geojson) => {
        const featuresJatim = geojson.features.filter(
          (feature) => feature.properties?.NAME_1 === "Jawa Timur",
        );
        setGeo({ type: "FeatureCollection", features: featuresJatim });
      })
      .catch((error) => console.error("Gagal memuat geojson", error));
  }, []);

  if (!geo) return <div>Loading map...</div>;

  return (
    <div
      className="map-view"
      style={{ position: "relative", height: "100%", width: "100%" }}
    >
      <MapContainer
        center={[-7.75, 112.7]}
        zoom={9}
        minZoom={7}
        maxZoom={11}
        maxBoundsViscosity={1}
        dragging={true}
        inertia={true}
        doubleClickZoom={true}
        scrollWheelZoom={true}
        touchZoom={true}
        boxZoom={true}
        keyboard={true}
        style={{ height: "100%", width: "100%" }}
        zoomControl={true}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapPolygons
          geo={geo}
          selected={selected}
          setSelected={setSelected}
          active={active}
          setActive={setActive}
          statusFilter={statusFilter}
          metric={metric}
          metricIndex={metricIndex}
          onHoverChange={setHoverState}
          onActiveCenterChange={setActiveCenter}
        />
      </MapContainer>

      {/* DYNAMIC HOVER POPUP (MICE FOLLOW) */}
      {hoverState?.row && hoverState.row.kabupaten_key !== active ? (
        <HoverInfoPopup
          open
          row={rows?.find((r) => r.kabupaten_key === hoverState.row.kabupaten_key) || hoverState.row}
          position={hoverState.position}
          metric={metric}
        />
      ) : null}

      {/* DYNAMIC CLICK POPUP (FIXED TO CENTROID) */}
      {active &&
      activeCenter &&
      rows?.find((r) => r.kabupaten_key === active) ? (
        <HoverInfoPopup
          open
          row={rows.find((r) => r.kabupaten_key === active)}
          position={activeCenter}
          metric={metric}
          isFixed={true}
        />
      ) : null}
    </div>
  );
}
