import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";

// next/font descarga la fuente en el build y la sirve desde tu propio servidor:
// sin peticiones a Google en tiempo de ejecución y sin saltos de diseño al cargar.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter", // crea la variable CSS que globals.css ya espera
  display: "swap",          // muestra texto con fuente alternativa mientras carga
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

// Metadatos para el <head>: título de pestaña y descripción (SEO).
export const metadata: Metadata = {
  title: "SupportMind",
  description:
    "Plataforma inteligente para la gestión, clasificación y análisis de solicitudes de atención al cliente.",
};

// El layout raíz envuelve TODAS las páginas de la aplicación.
// "children" es la página activa en cada momento.
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // lang="es" ayuda a lectores de pantalla y navegadores a pronunciar y traducir bien.
    // Aplicar las dos variables de fuente al <html> las deja disponibles en todo el documento.
    <html lang="es" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}