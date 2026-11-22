"use client";

import React, { useEffect, useState } from "react";
import { Sun, Moon, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [isMounted, setIsMounted] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const stored = localStorage.getItem("kanban-theme") as "light" | "dark" | null;
    if (stored) {
      setTheme(stored);
      document.documentElement.classList.toggle("dark", stored === "dark");
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark");
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleTheme = () => {
    setIsAnimating(true);
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("kanban-theme", nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");

    setTimeout(() => {
      setIsAnimating(false);
    }, 700);
  };

  if (!isMounted) {
    return (
      <div className="h-10 w-10 rounded-2xl bg-white/50 border border-slate-200/50" />
    );
  }

  const isDark = theme === "dark";

  return (
    <div className="relative flex items-center justify-center">
      {/* Radiant Sunburst / Dawn Halo when user clicks */}
      {isAnimating && (
        <span
          className={cn(
            "pointer-events-none absolute inset-0 -m-3 rounded-full animate-sunburst",
            isDark
              ? "bg-gradient-to-r from-indigo-500/30 to-purple-500/30 blur-md"
              : "bg-gradient-to-r from-amber-400/40 to-orange-400/30 blur-md"
          )}
        />
      )}

      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? "Ganti ke Light Mode" : "Ganti ke Dark Mode"}
        className={cn(
          "relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl transition-all duration-300 ease-out select-none focus:outline-none",
          "border active:scale-95",
          isDark
            ? "bg-slate-900 text-amber-300 border-slate-700/80 shadow-neu-dark-flat hover:border-slate-600 hover:shadow-moonrise-glow"
            : "bg-white text-amber-500 border-slate-200/80 shadow-neu-flat-sm hover:border-amber-200 hover:shadow-sunrise-glow"
        )}
      >
        {isDark ? (
          // Moon Rising with starry twinkle
          <div
            key="moon"
            className={cn(
              "flex items-center justify-center",
              isAnimating && "animate-moonrise"
            )}
          >
            <Moon className="h-4 w-4 fill-amber-300/20 text-amber-300 transition-transform duration-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.5)]" />
            <span className="absolute -top-0.5 right-1 h-1 w-1 rounded-full bg-indigo-300 animate-ping opacity-60" />
          </div>
        ) : (
          // Sun Rising with vibrant radiant beams
          <div
            key="sun"
            className={cn(
              "flex items-center justify-center",
              isAnimating && "animate-sunrise"
            )}
          >
            <Sun className="h-4 w-4 fill-amber-400/30 text-amber-500 transition-transform duration-300 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
            <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse opacity-75" />
          </div>
        )}
      </button>
    </div>
  );
}
