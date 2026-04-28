"use client";
import { motion } from "framer-motion";
import type { Prediction } from "@/lib/types";

interface Props {
  driverNumber: number;
  driverCode: string;
  constructorId: string;
  color: string;
  cx: number;
  cy: number;
  isLive: boolean;
  prediction?: Prediction;
  onHover: (driverNumber: number | null, cx: number, cy: number) => void;
}

export default function DriverDot({ driverNumber, color, cx, cy, isLive, onHover }: Props) {
  const shadowSize = isLive ? "0 0 8px" : "0 0 4px";
  return (
    <motion.g
      animate={{ x: cx, y: cy }}
      transition={{ duration: 0.35, ease: "linear" }}
      onHoverStart={() => onHover(driverNumber, cx, cy)}
      onHoverEnd={() => onHover(null, 0, 0)}
      style={{
        cursor: "pointer",
        filter: `drop-shadow(${shadowSize} ${color})`,
      }}
    >
      <motion.circle
        r={5}
        fill={color}
        stroke="rgba(255,255,255,0.8)"
        strokeWidth={1.5}
        whileHover={{ r: 7 }}
        transition={{ duration: 0.15 }}
      />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={5}
        fontWeight="bold"
        fill="white"
        pointerEvents="none"
      >
        {driverNumber}
      </text>
    </motion.g>
  );
}
