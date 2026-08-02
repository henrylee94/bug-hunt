import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { Navigation } from "@/components/layout/navigation";
import { Footer } from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "Bug Hunt — Can you spot the bug?",
  description: "One production-style coding problem every day. Find the failure, choose the best fix, and build your debugging streak.",
  keywords: ["coding", "debugging", "challenges", "programming", "typescript", "javascript"],
  openGraph: {
    title: "Bug Hunt — Can you spot the bug?",
    description: "One production-style coding problem every day. Find the failure, choose the best fix, and build your debugging streak.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>
          <div className="relative flex min-h-screen flex-col">
            <Navigation />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
