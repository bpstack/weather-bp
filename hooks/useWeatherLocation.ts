"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  GeocodingCity,
  getUserLocation,
  reverseGeocode,
  haversineKm,
  MIN_MOVE_KM,
} from "@/app/weather/services/city-utils";

const STORAGE_KEY_CITY = "weather-bp-selected-city";
const STORAGE_KEY_MODE = "weather-bp-location-mode";
// Last city found by GPS: shown at once on the next visit, and the only one
// available when that visit is offline.
const STORAGE_KEY_LAST_GPS = "weather-bp-last-gps-city";

function readCity(key: string): GeocodingCity | null {
  const stored = localStorage.getItem(key);
  if (!stored) return null;
  try {
    const city = JSON.parse(stored);
    return Number.isFinite(city?.latitude) &&
      Number.isFinite(city?.longitude) &&
      typeof city.name === "string"
      ? city
      : null;
  } catch {
    return null;
  }
}

export function useWeatherLocation() {
  // Start null on both server and client to avoid hydration mismatch;
  // the stored city / geolocation is resolved in the effect below.
  const [selectedCity, setSelectedCityState] = useState<GeocodingCity | null>(
    null,
  );
  const [isInitializing, setIsInitializing] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  // Whether the device is being followed. Off for a manual pick, so the
  // browser never asks for permission on behalf of a city chosen by hand.
  const [isFollowing, setIsFollowing] = useState(false);

  // Last city found by GPS, to gate re-lookups by distance.
  const lastFixRef = useRef<GeocodingCity | null>(null);
  // Bumped by every location decision; a slower, older one must not win.
  const requestRef = useRef(0);

  const applyFix = useCallback((city: GeocodingCity) => {
    lastFixRef.current = city;
    setSelectedCityState(city);
    localStorage.setItem(STORAGE_KEY_MODE, "gps");
    localStorage.removeItem(STORAGE_KEY_CITY);
    // "XX" is the placeholder used when the city name could not be resolved.
    if (city.country_code !== "XX") {
      localStorage.setItem(STORAGE_KEY_LAST_GPS, JSON.stringify(city));
    }
  }, []);

  // Manual selection: pins a city and stops following. Persisted so it
  // survives reloads.
  const setSelectedCity = useCallback((city: GeocodingCity) => {
    requestRef.current++;
    setIsFollowing(false);
    setIsLocating(false);
    setLocationError(null);
    setSelectedCityState(city);
    localStorage.setItem(STORAGE_KEY_CITY, JSON.stringify(city));
    localStorage.setItem(STORAGE_KEY_MODE, "manual");
  }, []);

  // One-shot geolocation; success (re)enables following. On failure the
  // current city stays, pinned or not: there is nothing better to show.
  const requestGeolocation = useCallback(async () => {
    const request = ++requestRef.current;
    setIsLocating(true);
    setLocationError(null);

    const result = await getUserLocation(lastFixRef.current);
    if (request !== requestRef.current) return;

    if (result.city) {
      applyFix(result.city);
      setIsFollowing(true);
    } else {
      setLocationError(result.error);
    }
    setIsLocating(false);
  }, [applyFix]);

  // Initial resolution: a pinned city is restored as is; otherwise the last
  // GPS city is shown while the device is located again.
  useEffect(() => {
    const init = async () => {
      const isManual = localStorage.getItem(STORAGE_KEY_MODE) === "manual";
      const pinned = isManual ? readCity(STORAGE_KEY_CITY) : null;
      if (pinned) {
        setSelectedCityState(pinned);
        setIsInitializing(false);
        return;
      }
      const last = readCity(STORAGE_KEY_LAST_GPS);
      if (last) {
        lastFixRef.current = last;
        setSelectedCityState(last);
        setIsInitializing(false);
      }
      await requestGeolocation();
      setIsInitializing(false);
      // Permission was granted before, so a slow first fix can still arrive
      // through the watch; unless a city was picked by hand meanwhile.
      if (last && localStorage.getItem(STORAGE_KEY_MODE) !== "manual") {
        setIsFollowing(true);
      }
    };
    init();
  }, [requestGeolocation]);

  // Follow movement: re-geocode after meaningful moves.
  useEffect(() => {
    if (!isFollowing || !navigator.geolocation) return;

    let cancelled = false;
    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const last = lastFixRef.current;
        if (
          last &&
          haversineKm(last.latitude, last.longitude, latitude, longitude) <
            MIN_MOVE_KM
        ) {
          return;
        }
        const city = await reverseGeocode(latitude, longitude);
        if (!cancelled) applyFix(city);
      },
      () => {
        // Ignore watch errors; the one-shot locate already surfaces them.
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );

    return () => {
      cancelled = true;
      navigator.geolocation.clearWatch(watchId);
    };
  }, [isFollowing, applyFix]);

  return {
    selectedCity,
    setSelectedCity,
    isInitializing,
    isLocating,
    locationError,
    requestGeolocation,
  };
}
