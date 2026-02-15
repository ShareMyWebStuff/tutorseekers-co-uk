import { Header } from "@/components/header";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/footer";

export const metadata: Metadata = {
  title: "web",
  description: "Next.js app in npm + turbo monorepo"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}