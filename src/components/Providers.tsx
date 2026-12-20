"use client";

import type { ReactNode } from "react";
import { I18nProvider } from "@/lib/i18n";
import { Toaster } from "./Toaster";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <I18nProvider>
      {children}
      <Toaster />
    </I18nProvider>
  );
}
