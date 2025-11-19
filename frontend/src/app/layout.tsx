import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Predicciones de Fútbol",
  description: "App de predicciones y exploración de partidos",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <header className="sticky top-0 z-30 w-full border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">⚽</span>
              <span className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Predicciones</span>
            </div>
            <nav className="flex items-center gap-2 sm:gap-4">
              <a
                href="/info"
                className="inline-flex items-center rounded-lg border border-transparent bg-transparent px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                Inicio
              </a>
              <a
                href="/historicos"
                className="inline-flex items-center rounded-lg border border-transparent bg-transparent px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-zinc-300 dark:hover:bg-emerald-900/20 dark:hover:text-emerald-400"
              >
                Históricos
              </a>
              <a
                href="/proximos"
                className="inline-flex items-center rounded-lg border border-transparent bg-transparent px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-sky-600 hover:bg-sky-50 hover:text-sky-700 dark:text-zinc-300 dark:hover:bg-sky-900/20 dark:hover:text-sky-400"
              >
                Próximos
              </a>
              <a
                href="/predicciones"
                className="inline-flex items-center rounded-lg border border-transparent bg-transparent px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                Predicciones
              </a>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
