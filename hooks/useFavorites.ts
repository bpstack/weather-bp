"use client";

import { useCallback, useState } from "react";
import useSWR from "swr";
import {
  GeocodingCity,
  isSameCity,
  isStoredCity,
} from "@/app/weather/services/city-utils";
import {
  fetchCurrentTemperatures,
  roundCoord,
} from "@/app/weather/services/weather-service";

const STORAGE_KEY = "weather-bp-favorites";

function readFavorites(): GeocodingCity[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter(isStoredCity) : [];
  } catch {
    return [];
  }
}

export interface FavoriteCity {
  city: GeocodingCity;
  /** °C; null while loading, or when it could not be fetched. */
  temperature: number | null;
}

/** Cities the user has starred, on this device only, with their temperature. */
export function useFavorites() {
  // Hydration-safe: nothing that shows favourites is rendered on the server.
  const [cities, setCities] = useState(readFavorites);

  const { data: temperatures } = useSWR(
    cities.length
      ? [
          "favorites",
          ...cities.map(
            (c) => `${roundCoord(c.latitude)},${roundCoord(c.longitude)}`,
          ),
        ]
      : null,
    () => fetchCurrentTemperatures(cities),
    {
      refreshInterval: 15 * 60_000,
      focusThrottleInterval: 5 * 60_000,
    },
  );

  const toggleFavorite = useCallback(
    (city: GeocodingCity) => {
      const next = cities.some((c) => isSameCity(c, city))
        ? cities.filter((c) => !isSameCity(c, city))
        : [...cities, city];
      setCities(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    },
    [cities],
  );

  const favorites: FavoriteCity[] = cities.map((city, i) => ({
    city,
    temperature: temperatures?.[i] ?? null,
  }));

  return { favorites, toggleFavorite };
}
