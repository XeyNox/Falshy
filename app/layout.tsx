import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Falshy — Portfolio",
  description: "Portfolio illustration de Falshy",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="h-full">
      <body className="min-h-full flex flex-col bg-paper text-ink font-body antialiased">
        {children}
      </body>
    </html>
  );
}
