import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KANYADANA — Hampers & Parcel",
  description: "Temukan parcel dan hampers pilihan dari KANYADANA.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
