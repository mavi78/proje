/**
 * Theme Provider - Global tema sağlayıcısı
 * Tüm sayfalarda tutarlı tasarım için tema yönetimi
 */
"use client";

import React from "react";

interface ThemeContextType {
  theme: "light" | "dark";
  toggleTheme: () => void;
  salonName: string;
  salonColors: {
    primary: string;
    secondary: string;
    accent: string;
  };
}

const ThemeContext = React.createContext<ThemeContextType | undefined>(
  undefined
);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = React.useState<"light" | "dark">("light");

  const toggleTheme = () => {
    setTheme(prev => (prev === "light" ? "dark" : "light"));
  };

  const salonName = "Yıldız Bayan Kuaförü";
  const salonColors = {
    primary: "rose", // Rose gold
    secondary: "purple", // Lavender
    accent: "amber", // Champagne gold
  };

  React.useEffect(() => {
    // System theme detection
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setTheme(mediaQuery.matches ? "dark" : "light");

    const handleChange = (e: MediaQueryListEvent) => {
      setTheme(e.matches ? "dark" : "light");
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  React.useEffect(() => {
    // Apply theme to document
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <ThemeContext.Provider
      value={{ theme, toggleTheme, salonName, salonColors }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = React.useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
