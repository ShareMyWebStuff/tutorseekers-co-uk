import { Header } from "@/components/header";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/footer";

export const metadata: Metadata = {
  title: "web",
  description: "Next.js app in npm + turbo monorepo"
};

export const viewport: Viewport = {
  // Kept explicit so mobile browsers do not switch chrome/UI into dark mode.
  colorScheme: "light",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e7e9ec" },
    { media: "(prefers-color-scheme: dark)", color: "#e7e9ec" }
  ]
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      style={{ colorScheme: "only light", backgroundColor: "hsl(var(--background))" }}
    >
      <body
        className="min-h-screen flex flex-col"
        style={{ colorScheme: "only light", backgroundColor: "hsl(var(--background))", color: "hsl(var(--foreground))" }}
      >
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
