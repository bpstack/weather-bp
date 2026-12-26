"use client";

import { useEffect, useRef } from "react";
import { GeocodingCity, isSameCity } from "@/app/weather/services/city-utils";
import type { FavoriteCity } from "@/hooks/useFavorites";

interface Props {
  favorites: FavoriteCity[];
  selectedCity: GeocodingCity;
  onSelect: (city: GeocodingCity) => void;
  formatTemp: (t: number | null) => string;
}

const FADE = "28px";

/** Fades the edges that hide more cities; an edge with nothing past it stays. */
function fadeHiddenEdges(list: HTMLElement) {
  // One pixel of slack: scroll positions are fractional on some screens.
  const before = list.scrollLeft > 1;
  const after = list.scrollLeft + list.clientWidth < list.scrollWidth - 1;
  list.style.setProperty("--fade-left", before ? FADE : "0px");
  list.style.setProperty("--fade-right", after ? FADE : "0px");
}

/** One-tap switch between starred cities, each with its current temperature. */
export default function FavoriteCities({
  favorites,
  selectedCity,
  onSelect,
  formatTemp,
}: Props) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    fadeHiddenEdges(list);
    if (typeof ResizeObserver === "undefined") return;
    // The items too: they grow when their temperature arrives.
    const observer = new ResizeObserver(() => fadeHiddenEdges(list));
    [list, ...list.children].forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [favorites.length]);

  if (favorites.length === 0) return null;

  return (
    <nav aria-label="Ciudades favoritas" className="mb-4">
      <ul
        ref={listRef}
        onScroll={(e) => fadeHiddenEdges(e.currentTarget)}
        className="flex gap-2 overflow-x-auto p-1 pb-2 -m-1 max-w-none"
        style={{
          maskImage:
            "linear-gradient(to right, transparent, black var(--fade-left, 0px), black calc(100% - var(--fade-right, 0px)), transparent)",
          scrollbarWidth: "thin",
          scrollbarColor: "var(--chart-grid) transparent",
        }}
      >
        {favorites.map(({ city, temperature }) => {
          const isCurrent = isSameCity(city, selectedCity);
          return (
            <li key={`${city.latitude},${city.longitude}`}>
              <button
                type="button"
                onClick={() => onSelect(city)}
                aria-current={isCurrent ? "true" : undefined}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-sm whitespace-nowrap ${
                  isCurrent
                    ? "bg-accent-soft border-accent-border font-semibold text-text-primary"
                    : "bg-white/40 dark:bg-white/[0.045] border-border text-text-secondary hover:text-text-primary"
                }`}
              >
                {city.name}
                {temperature !== null && (
                  <span className="text-text-primary font-medium">
                    {formatTemp(temperature)}°
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
