"use client";

import useSWR from "swr";
import { GeocodingCity } from "@/app/weather/services/city-utils";
import {
  fetchWeather,
  roundCoord,
} from "@/app/weather/services/weather-service";

const MINUTE = 60_000;

/**
 * Forecast for a city, kept fresh while the app is open. A failed refresh
 * leaves the previous forecast in `weather` and sets `error`: the caller
 * decides how to say so, but must not hide valid data.
 */
export function useWeatherData(city: GeocodingCity | null) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    // By place, not by id: every GPS fix gets a new id.
    city
      ? ["weather", roundCoord(city.latitude), roundCoord(city.longitude)]
      : null,
    () =>
      city
        ? fetchWeather({
            latitude: city.latitude,
            longitude: city.longitude,
            cityName: city.name,
            country: city.country,
          })
        : null,
    {
      // Open-Meteo updates current conditions every 15 minutes.
      refreshInterval: 15 * MINUTE,
      focusThrottleInterval: 5 * MINUTE,
      // SWR pauses the interval while there is an error, so retries must not
      // run out: two quick ones, then one a minute.
      onErrorRetry: (_err, _key, _config, revalidate, { retryCount }) => {
        setTimeout(
          () => revalidate({ retryCount }),
          retryCount <= 2 ? 5_000 : MINUTE,
        );
      },
    },
  );

  return {
    weather: data ?? null,
    error,
    isLoading,
    isRefreshing: isValidating,
    refresh: () => mutate(),
  };
}
