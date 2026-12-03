import type { Metadata } from "next";
import { Caveat, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-sketch",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nocturnal Drafting Desk — Local-First Kanban Board",
  description:
    "Zero-login, local-first open-source Kanban workspace built with Next.js App Router, stateless Hono API, Zustand, and Bun.",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('nocturnal-theme');
    var isLight = saved === 'light';
    document.documentElement.classList.toggle('dark', !isLight);
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable} ${caveat.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen overflow-hidden bg-[var(--bg-canvas)] text-[var(--ink-primary)] font-sans antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
