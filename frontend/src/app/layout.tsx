import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "F1 Dock 2026",
  description: "Real-time F1 weekend tracker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} h-screen overflow-hidden bg-[#0a0a0a]`}>
        {children}
      </body>
    </html>
  );
}
