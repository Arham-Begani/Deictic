import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Deictic — resolve the visual referent",
  description: "Accessible STEM captions that make visual references explicit.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
