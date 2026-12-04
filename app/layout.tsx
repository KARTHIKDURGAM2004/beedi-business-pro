import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beedi Company Management",
  description: "Daily beedi collection and tobacco and leaf stock records"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
