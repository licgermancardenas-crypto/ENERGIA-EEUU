import type { Metadata, Viewport } from "next";

import "./globals.css";

export const metadata: Metadata = {
  // URLs absolutas para las imágenes de vista previa al compartir (opengraph-image)
  metadataBase: new URL("https://energia-eeuu.vercel.app"),
  title: "Pulso Energético de EE. UU. — Petróleo y gas",
  description:
    "Precios, inventarios, producción, consumo y la red de gas natural de EE. UU., con datos oficiales de la EIA.",
  authors: [{ name: "Germán Cárdenas" }],
  openGraph: {
    images: [{ url: "/og-semana.png", width: 1200, height: 630, alt: "Pulso Energético de EE. UU.: la semana en 30 segundos, con datos de la EIA" }],
  },
  twitter: { card: "summary_large_image", images: ["/og-semana.png"] },
};

export const viewport: Viewport = { themeColor: "#0b1f3a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  );
}
