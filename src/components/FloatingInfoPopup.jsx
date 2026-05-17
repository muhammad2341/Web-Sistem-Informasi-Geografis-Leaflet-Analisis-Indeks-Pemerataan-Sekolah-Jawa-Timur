import React from "react";
import { FloatingStaticsPanel } from "./FloatingInfoPanels";

export default function FloatingInfoPopup({
  open,
  row,
  metric,
  provinceAvgRatio,
}) {
  if (!open || !row) return null;

  return (
    <div
      key={row.kabupaten_key || row.kabupaten}
      className="absolute left-4 top-[88px] z-[2000] max-w-[calc(100vw-2rem)]"
    >
      <FloatingStaticsPanel row={row} provinceAvgRatio={provinceAvgRatio} />
    </div>
  );
}
