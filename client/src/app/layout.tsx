import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Tiro_Bangla,
} from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const tiroBangla = Tiro_Bangla({
  subsets: ["bengali", "latin"],
  weight: "400",
  variable: "--font-tiro-bangla",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "messArea — Verified Student Mess & Hostel Seats",
  description:
    "Find verified student mess and hostel seats by city and area, book without double-booking, and pay securely in BDT.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialHasSession = cookieStore.has("access_token");

  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${tiroBangla.variable} ${mono.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-white font-sans text-[#141413] antialiased">
        <AuthProvider initialHasSession={initialHasSession}>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
