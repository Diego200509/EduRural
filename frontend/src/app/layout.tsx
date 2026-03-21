import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { SiteHeader } from "@/components/layout/site-header";
import { AuthProvider } from "@/components/providers/auth-provider";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EduRural — Deserción escolar rural",
  description: "Seguimiento de estudiantes y asistencia en contexto rural",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <div className="from-primary/[0.06] via-background to-muted/50 dark:from-primary/10 dark:via-background dark:to-muted/20 relative min-h-screen bg-gradient-to-b">
            <SiteHeader />
            <main className="flex-1 pb-6 sm:pb-8">{children}</main>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
