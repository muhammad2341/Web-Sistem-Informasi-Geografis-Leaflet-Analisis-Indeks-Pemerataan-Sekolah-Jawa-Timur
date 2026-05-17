import React from "react";
import { DynamicHoverPopup } from "./FloatingInfoPanels";

export default function HoverInfoPopup({
  open,
  row,
  position,
  metric,
  isFixed = false,
}) {
  return (
    <DynamicHoverPopup
      open={open}
      row={row}
      position={position}
      metric={metric}
      isFixed={isFixed}
    />
  );
}
