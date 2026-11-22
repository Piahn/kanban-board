import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kanban Board - Neumorphism Style",
  description: "Modern Kanban board with Next.js App Router, Hono backend, Zustand store, and soft Neumorphic UI design.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="bg-neu-base text-slate-800 min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
