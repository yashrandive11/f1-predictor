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
  prediction?: Prediction;
  onHover: (driverNumber: number | null, cx: number, cy: number) => void;
}

export default function DriverDot({ driverNumber, driverCode, color, cx, cy, prediction, onHover }: Props) {
  return (
    <motion.g
      animate={{ x: cx, y: cy }}
      transition={{ duration: 0.35, ease: "linear" }}
      onHoverStart={() => onHover(driverNumber, cx, cy)}
      onHoverEnd={() => onHover(null, 0, 0)}
      style={{ cursor: "pointer" }}
    >
      <motion.circle
        r={8}
        fill={color}
        stroke="white"
        strokeWidth={1.5}
        whileHover={{ r: 11 }}
        transition={{ duration: 0.15 }}
      />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={7}
        fontWeight="bold"
        fill="white"
        pointerEvents="none"
      >
        {driverNumber}
      </text>
    </motion.g>
  );
}
