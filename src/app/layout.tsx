import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { AppProvider } from "@/components/AppProvider";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BisayaBuddy — Learn Bisaya (Cebuano)",
  description:
    "Mobile-friendly, gamified Bisaya (Cebuano) language trainer. Master the top 500 most used words starting with the first 50, complete with spoken audio and voice recording practice.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BisayaBuddy",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#16A34A",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={nunito.variable}>
      <body className="font-sans antialiased bg-slate-50 text-slate-900 min-h-dvh">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
