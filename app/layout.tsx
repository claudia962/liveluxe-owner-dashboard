import type { Metadata } from "next";
import { Merriweather_Sans, Montserrat } from "next/font/google";
import "./globals.css";

const heading = Merriweather_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
  weight: ["400", "500", "700", "800"],
});

const body = Montserrat({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "LiveLuxe — Owner Portal",
  description: "Your LiveLuxe property performance, bookings, and statements.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body className="min-h-screen bg-canvas text-charcoal antialiased">{children}</body>
    </html>
  );
}
