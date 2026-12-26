"use client";

import { GeocodingCity, isSameCity } from "@/app/weather/services/city-utils";
import type { FavoriteCity } from "@/hooks/useFavorites";

interface Props {
  favorites: FavoriteCity[];
  selectedCity: GeocodingCity;
  onSelect: (city: GeocodingCity) => void;
  formatTemp: (t: number | null) => string;
}

/** One-tap switch between starred cities, each with its current temperature. */
export default function FavoriteCities({
  favorites,
  selectedCity,
  onSelect,
  formatTemp,
}: Props) {
  if (favorites.length === 0) return null;

  return (
    <nav aria-label="Ciudades favoritas" className="mb-4">
      <ul
        className="flex gap-2 overflow-x-auto p-1 -m-1 max-w-none"
        style={{ scrollbarWidth: "none" }}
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
