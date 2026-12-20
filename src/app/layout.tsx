import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Дай лапу — найди друга и помоги приютам",
  description:
    "Каталог животных из приютов, заявки на знакомство и прозрачные сборы на помощь.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru">
      <body>
        <SiteHeader />
        {children}
        <footer className="site-footer">
          <div className="footer-inner">
            <Link aria-label="Дай лапу — на главную" className="brand footer-brand" href="/">
              <span aria-hidden="true" className="brand-mark">д</span>
              <span>Дай лапу</span>
            </Link>
            <p>Дом начинается с заботы.</p>
            <span>© Дай лапу, 2026</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
