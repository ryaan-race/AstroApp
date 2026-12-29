"use client";

import { useEffect, type ReactNode } from "react";
import { useAccount, useLocked } from "@/lib/account";
import { Lock } from "./Lock";

/** Applies the chosen theme to the document and gates the app behind the lock screen. */
export function Gate({ children }: { children: ReactNode }) {
  const { theme } = useAccount();
  const locked = useLocked();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "auto") delete root.dataset.theme;
    else root.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle("locked", locked);
  }, [locked]);

  return locked ? <Lock /> : <>{children}</>;
}
