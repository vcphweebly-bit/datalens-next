import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DataLens — codewright.space",
  description: "DataLens by codewright.space for dataset ingestion, analytics, rankings, risk detection, and export workflows.",
  icons: {
    icon: "/nodejs.png",
    shortcut: "/nodejs.png",
    apple: "/nodejs.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
