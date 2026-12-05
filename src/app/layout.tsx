import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "INSTRUMENTO DE TESIS",
  description: "Herramienta digital inteligente para la creación y validación de instrumentos científicos",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="flex min-h-dvh flex-col antialiased">
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="flex h-(--footer-h) shrink-0 items-center justify-center border-t border-black/5 px-4 text-center text-xs text-slate-500">
          Desarrollado por Menacho Torres Zaida
        </footer>
      </body>
    </html>
  );
}
