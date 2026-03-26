import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "PulseGrid — Real-Time Device Monitoring",
  description:
    "PulseGrid is a high-performance Remote Monitoring and Management (RMM) platform with real-time device visibility, intelligent UI updates, and automation workflows.",
  keywords: ["monitoring", "RMM", "devices", "real-time", "dashboard", "IoT"],
  authors: [{ name: "PulseGrid" }],
  openGraph: {
    title: "PulseGrid — Real-Time Device Monitoring",
    description:
      "Monitor thousands of devices in real-time with backpressure-aware streaming.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body className="bg-surface-0 text-text-primary antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
