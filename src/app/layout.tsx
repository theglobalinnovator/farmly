// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Figtree, Bricolage_Grotesque } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { AppProvider } from "./context/AppContext";
import SmoothScroll from "@/components/providers/SmoothScroll";
import { UIProvider } from "@/components/providers/UIProvider";
import AppShell from "@/components/layout/AppShell";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Farmly: fresh produce straight from local farms",
  description:
    "Buy fresh produce directly from farms around Ilorin. Shop alone or buy together with others to pay less.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9ffe4" },
    { media: "(prefers-color-scheme: dark)", color: "#0f2a1c" },
  ],
};

// Applies the saved theme before the page paints, so there is no light/dark flash
const themeScript = `
try {
  var t = localStorage.getItem("farmly_theme") || "light";
  document.documentElement.classList.toggle("dark", t === "dark");
} catch (e) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${figtree.variable} ${bricolage.variable}`} suppressHydrationWarning>
      <body className="bg-canvas text-ink font-sans antialiased m-0 p-0">
        <Script id="farmly-theme" strategy="beforeInteractive">
          {themeScript}
        </Script>
        <AppProvider>
          <UIProvider>
            <SmoothScroll>
              <AppShell>{children}</AppShell>
            </SmoothScroll>
          </UIProvider>
        </AppProvider>
      </body>
    </html>
  );
}