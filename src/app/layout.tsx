import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";

const display = Fraunces({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-display" });
const body = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body" });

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
