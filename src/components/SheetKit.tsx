"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { initBiro, initMonument, initRise, initTheme } from "@/lib/sheet-kit";

/**
 * Mounts the shared "sheet and biro" kit (src/lib/sheet-kit.js, a verbatim copy of the
 * workspace's shared/sheet-kit.js). This is a client component that renders nothing;
 * every init returns its own cleanup. The background is `<Stars />` (matching
 * portofolio.ardmst.my.id), so `initSheet()` is not mounted.
 */
export function SheetKit() {
  const pathname = usePathname();

  // Once for the whole visit: none of these depends on the page that is showing.
  useEffect(() => {
    const offs = [initTheme(), initRise(), initBiro()];
    return () => offs.forEach((off) => off());
  }, []);

  // Per page: the monument's letters belong to the page that is showing.
  useEffect(() => initMonument(), [pathname]);

  return null;
}
