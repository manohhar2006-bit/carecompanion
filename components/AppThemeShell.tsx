"use client";

import React from "react";
import { useAppState } from "@/context/AppContext";

interface AppThemeShellProps {
  children: React.ReactNode;
}

export default function AppThemeShell({ children }: AppThemeShellProps) {
  const { theme } = useAppState();

  // Apply dark mode whenever saved theme is "dark" across all routes (including "/")
  const isDark = theme === "dark";

  return (
    <div
      className={`min-h-screen flex flex-col flex-1 w-full transition-colors duration-200 ${
        isDark ? "app-dark" : ""
      }`}
    >
      {children}
    </div>
  );
}
