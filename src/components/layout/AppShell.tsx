// src/components/layout/AppShell.tsx
"use client";

import { usePathname } from "next/navigation";
import { Toaster } from "react-hot-toast";
import Navbar from "./Navbar";
import MobileTabBar from "./MobileTabBar";
import CartDrawer from "./CartDrawer";
import BecomeSellerModal from "./BecomeSellerModal";

// Pages that have their own layout (dashboards, login). Phase 9 brings them into the shell.
// The old /auth, /consumer and /vendor URLs redirect before rendering, so they aren't listed.
const OWN_LAYOUT = ["/login", "/account", "/sell"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hasOwnLayout = OWN_LAYOUT.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  // Toasts and the "open your shop" window work on every page, including login and the dashboards
  const shared = (
    <>
      <BecomeSellerModal />
      <Toaster
        position="top-center"
        containerStyle={{ top: hasOwnLayout ? 16 : 88 }}
        toastOptions={{
          style: {
            background: "var(--surface)",
            color: "var(--ink)",
            border: "1px solid var(--line)",
            borderRadius: "999px",
            fontSize: "14px",
            fontWeight: 600,
          },
          success: { iconTheme: { primary: "#2f8f4e", secondary: "#fff" } },
        }}
      />
    </>
  );

  if (hasOwnLayout) {
    return (
      <>
        {children}
        {shared}
      </>
    );
  }

  return (
    <>
      <Navbar />
      {/* Room for the floating navbar on top and the tab bar on phones */}
      <div className="pb-28 pt-20 md:pb-0 md:pt-24">{children}</div>
      <MobileTabBar />
      <CartDrawer />
      {shared}
    </>
  );
}