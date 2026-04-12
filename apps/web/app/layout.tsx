import { Header } from "@/components/header";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/footer";

const siteDescription =
  "Find trusted private tutors by subject, level, location and real availability. Message tutors, book lessons, and keep homework, lesson summaries and tutor notes organised in one place.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.tutorseekers.co.uk"),
  applicationName: "TutorSeekers",
  title: {
    default: "TutorSeekers | Find private tutors in the UK",
    template: "%s | TutorSeekers"
  },
  description: siteDescription,
  openGraph: {
    type: "website",
    siteName: "TutorSeekers",
    title: "TutorSeekers | Find private tutors in the UK",
    description: siteDescription,
    url: "/"
  },
  twitter: {
    card: "summary_large_image",
    title: "TutorSeekers | Find private tutors in the UK",
    description: siteDescription
  },
  alternates: {
    canonical: "/"
  }
};

export const viewport: Viewport = {
  // Kept explicit so mobile browsers do not switch chrome/UI into dark mode.
  colorScheme: "light",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#f7fafc" }
  ]
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      style={{ colorScheme: "only light", backgroundColor: "hsl(var(--background))" }}
    >
      <body
        className="min-h-screen flex flex-col antialiased"
        style={{ colorScheme: "only light", backgroundColor: "hsl(var(--background))", color: "hsl(var(--foreground))" }}
      >
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
