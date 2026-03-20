import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "World Happiness Predictor",
  description: "Predict happiness scores by country using ML",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="noise">{children}</body>
    </html>
  );
}
