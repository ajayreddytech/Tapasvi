import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tapasvi: Fasting Tracker",
  description: "Ekadashi and major festival fasts with exact timings for where you are.",
  applicationName: "Tapasvi",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Tapasvi", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

// viewport-fit=cover lets the app draw under the status bar and notch, with no white gap.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b0a12",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body suppressHydrationWarning className="min-h-dvh bg-night font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
