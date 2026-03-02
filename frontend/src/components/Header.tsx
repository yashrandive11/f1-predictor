"use client";
import { motion } from "framer-motion";
import { Zap } from "lucide-react";
import Link from "next/link";

export default function Header() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="border-b border-white/10 bg-black/50 backdrop-blur-xl sticky top-0 z-40"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-white font-bold text-lg hover:opacity-80 transition-opacity">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span>F1 Predictor</span>
            <span className="text-xs text-white/40 font-normal ml-1">2026</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm text-white/60">
            <Link href="/" className="hover:text-white transition-colors">Predictions</Link>
            <Link href="/calendar" className="hover:text-white transition-colors">Calendar</Link>
            <Link href="/stats" className="hover:text-white transition-colors">Stats</Link>
          </nav>
        </div>
      </div>
    </motion.header>
  );
}
