import type { Metadata, Viewport } from "next";
import Link from "next/link";

import { Disclaimer } from "@/components/Disclaimer";
import { NavLinks } from "@/components/NavLinks";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Heart Failure Prediction",
    template: "%s · Heart Failure Prediction",
  },
  description:
    "Estimativa educacional de risco de doença cardíaca a partir de 11 variáveis clínicas, com comparação de modelos de Machine Learning.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0b" },
  ],
};

const REPO_URL = "https://github.com/GuiLD10/heart-failure-prediction";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
        >
          Pular para o conteúdo
        </a>

        <header className="border-b border-border bg-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 fill-critical">
                <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z" />
              </svg>
              Heart Failure Prediction
            </Link>
            <NavLinks />
          </div>
        </header>

        <Disclaimer />

        <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>

        <footer className="border-t border-border bg-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-4 text-sm text-ink-2">
            <p>
              Reimplementação individual de um projeto acadêmico da PUC-Campinas (2025). Dataset:
              Heart Failure Prediction (fedesoriano, Kaggle).
            </p>
            <a href={REPO_URL} className="underline underline-offset-2 hover:text-ink">
              Código no GitHub
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
