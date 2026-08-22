import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Deictic — resolve the visual referent",
  description: "Accessible STEM captions that make visual references explicit.",
  metadataBase: new URL("https://deictic.vercel.app"),
  openGraph: {
    title: "Deictic — resolve the visual referent",
    description: "Resolves \"this\", \"that\", and \"here\" in STEM lecture captions to the exact equation, term, or region on the board.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
