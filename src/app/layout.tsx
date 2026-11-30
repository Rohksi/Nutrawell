import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Header } from "@/components/Header";

const display = localFont({ src: "./fonts/fraunces-latin.woff2", weight: "500 600", variable: "--font-display" });
const body = localFont({ src: "./fonts/manrope-latin.woff2", weight: "400 700", variable: "--font-body" });

export const metadata: Metadata = {
  title: { default: "Nutrawell · Personalised health & wellness", template: "%s · Nutrawell" },
  description: "Consult the nutritionists you follow, buy verified supplements and track your progress in one place.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <Header />
        {children}
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-4 py-6 text-sm text-ink-muted sm:px-6">
            <span>© Nutrawell · Personalised health &amp; wellness</span>
            <span>Supplements support, not replace, medical advice. Only FSSAI-licensed products are listed.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
