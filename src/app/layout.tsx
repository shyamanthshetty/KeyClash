import type { Metadata } from "next";
import { Commissioner, Spline_Sans_Mono, Voltaire } from "next/font/google";
import "./globals.css";

const commissioner = Commissioner({
  variable: "--font-commissioner",
  subsets: ["latin"],
});

const splineSansMono = Spline_Sans_Mono({
  variable: "--font-spline-mono",
  subsets: ["latin"],
});

const voltaire = Voltaire({
  variable: "--font-voltaire",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KeyClash — Competitive Typing Arena",
  description:
    "Invite-only, deterministic typing challenges with attempt limits and live leaderboards.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${commissioner.variable} ${splineSansMono.variable} ${voltaire.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#191A18] font-sans text-[#F2F1ED] selection:bg-[#FF5500]/30 selection:text-[#F2F1ED]">
        {children}
      </body>
    </html>
  );
}
