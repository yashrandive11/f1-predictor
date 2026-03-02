import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import LiveIndicator from "@/components/LiveIndicator";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "F1 Predictor 2026",
  description: "Machine learning powered Formula 1 race predictions",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-gray-950 text-white min-h-screen`}>
        <Header />
        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <LiveIndicator />
      </body>
    </html>
  );
}
