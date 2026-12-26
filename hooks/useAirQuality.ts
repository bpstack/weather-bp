"use client";

import useSWR from "swr";
import { GeocodingCity } from "@/app/weather/services/city-utils";
import { fetchAirQuality } from "@/app/weather/services/air-quality";
import { roundCoord } from "@/app/weather/services/weather-service";

export function useAirQuality(city: GeocodingCity | null) {
  const { data } = useSWR(
    city
      ? ["air-quality", roundCoord(city.latitude), roundCoord(city.longitude)]
      : null,
    () =>
      city
        ? fetchAirQuality({
            latitude: city.latitude,
            longitude: city.longitude,
          })
        : null,
    {
      revalidateOnFocus: false,
      // Air quality moves slowly; don't hammer the endpoint.
      dedupingInterval: 10 * 60 * 1000,
      shouldRetryOnError: false,
    },
  );

  return data ?? null;
}
