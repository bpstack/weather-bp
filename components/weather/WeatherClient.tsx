"use client";

import { useState, useCallback } from "react";
import { track } from "@vercel/analytics";
import { GeocodingCity, isSameCity } from "@/app/weather/services/city-utils";
import {
  getDataAgeMinutes,
  icons,
  isNightTime,
  getWeatherBackground,
} from "@/app/weather/services/weather-utils";
import { codeToKey } from "@/components/weather/icons/WeatherIcon";
import { useTheme } from "@/components/ui/ThemeToggle";
import { useWeatherLocation } from "@/hooks/useWeatherLocation";
import { useCitySearch } from "@/hooks/useCitySearch";
import { useTempUnit } from "@/hooks/useTempUnit";
import { useFavorites } from "@/hooks/useFavorites";
import { useAirQuality } from "@/hooks/useAirQuality";
import { useNow } from "@/hooks/useNow";
import { useWeatherData } from "@/hooks/useWeatherData";
import CurrentWeather from "./sections/CurrentWeather";
import WeatherDetails from "./sections/WeatherDetails";
import Forecast from "./sections/Forecast";
import HourlyForecast from "./sections/HourlyForecast";
import CitySelector from "./sections/CitySelector";
import HeaderBar from "./sections/HeaderBar";
import FooterInfo from "./sections/FooterInfo";
import CityModal from "./sections/CityModal";
import WeatherAlerts from "./sections/WeatherAlerts";
import DataStatus from "./sections/DataStatus";
import FavoriteCities from "./sections/FavoriteCities";
import WeatherCharts from "./sections/WeatherCharts";
import { WeatherSkeleton, InitialSkeleton } from "./Skeletons";

// The forecast refreshes every 15 minutes and its "current" slot is itself up
// to 15 minutes old, so anything past this means refreshes are failing.
const STALE_AFTER_MIN = 45;

export default function WeatherClient() {
  const {
    selectedCity,
    setSelectedCity,
    isInitializing,
    isLocating,
    locationError,
    requestGeolocation,
  } = useWeatherLocation();

  const {
    showCitySelector,
    setShowCitySelector,
    searchQuery,
    setSearchQuery,
    selectedContinent,
    setSelectedContinent,
    filteredCities,
    searchLoading,
    searchFailed,
    resetSearch,
    continents,
  } = useCitySearch();

  const { tempUnit, setTempUnit, formatTemp } = useTempUnit();
  const airQuality = useAirQuality(selectedCity);
  const { favorites, toggleFavorite } = useFavorites();
  const [forecastDays, setForecastDays] = useState<7 | 16>(7);
  const theme = useTheme();

  const { weather, error, isLoading, isRefreshing, refresh } =
    useWeatherData(selectedCity);
  const now = useNow();
  const ageMinutes = weather ? getDataAgeMinutes(weather, now) : 0;
  const isStale = Boolean(error) || ageMinutes > STALE_AFTER_MIN;

  const handleCitySelect = useCallback(
    (city: GeocodingCity) => {
      setSelectedCity(city);
      setShowCitySelector(false);
      resetSearch();
      track("city_select", { city: city.name, country: city.country });
    },
    [setSelectedCity, setShowCitySelector, resetSearch],
  );

  const handleTempUnitChange = useCallback(
    (unit: "C" | "F") => {
      setTempUnit(unit);
      track("temp_unit_change", { unit });
    },
    [setTempUnit],
  );

  // Compute dynamic background from current weather condition
  const dynamicBg = weather
    ? getWeatherBackground(
        codeToKey(weather.current.weather_code, isNightTime(weather)),
        theme === "dark",
      )
    : undefined;

  const cityModal = showCitySelector ? (
    <CityModal
      filteredCities={filteredCities}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      searchLoading={searchLoading}
      searchFailed={searchFailed}
      continents={continents}
      selectedContinent={selectedContinent}
      setSelectedContinent={setSelectedContinent}
      handleCitySelect={handleCitySelect}
      setShowCitySelector={setShowCitySelector}
    />
  ) : null;

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-background p-4 pt-16">
        <HeaderBar status="loading" />
        <main className="max-w-4xl mx-auto">
          <InitialSkeleton />
        </main>
      </div>
    );
  }

  if (!selectedCity) {
    return (
      <div className="min-h-screen bg-background p-4 pt-20">
        <HeaderBar status="loading" />
        <main className="max-w-4xl mx-auto">
          <div className="py-16 text-center">
            <icons.MapPin className="w-12 h-12 mx-auto mb-6 text-text-tertiary" />
            <h2 className="text-2xl font-light text-text-primary mb-3">
              Selecciona una ubicación
            </h2>
            <p className="text-text-secondary mb-8 max-w-md mx-auto">
              No pudimos detectar tu ubicación automáticamente. Puedes
              intentarlo de nuevo o buscar una ciudad.
            </p>

            {locationError && (
              <div className="mb-6 text-sm text-amber-600 dark:text-amber-400 max-w-md mx-auto">
                {locationError}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={requestGeolocation}
                disabled={isLocating}
                className="px-5 py-2.5 rounded-full text-text-primary hover:bg-layer-2 transition-all text-sm font-medium disabled:opacity-50 flex items-center gap-2"
              >
                {isLocating ? (
                  <>
                    <icons.Loader2 className="w-4 h-4 animate-spin" />
                    Detectando...
                  </>
                ) : (
                  <>
                    <icons.Navigation className="w-4 h-4" />
                    Usar mi ubicación
                  </>
                )}
              </button>
              <button
                onClick={() => setShowCitySelector(true)}
                className="px-5 py-2.5 rounded-full bg-accent text-white hover:bg-accent-hover transition-all text-sm font-medium"
              >
                Buscar ciudad
              </button>
            </div>
          </div>

          <FooterInfo />
        </main>
        {cityModal}
      </div>
    );
  }

  return (
    <div
      className="min-h-screen p-4 pt-16"
      style={{
        background: dynamicBg ?? "var(--color-background)",
        transition: "background 0.5s ease",
      }}
    >
      <HeaderBar status={!weather ? "loading" : isStale ? "stale" : "live"} />
      <main className="max-w-4xl lg:max-w-6xl mx-auto">
        <CitySelector
          selectedCity={selectedCity}
          setShowCitySelector={setShowCitySelector}
          onLocate={requestGeolocation}
          isLocating={isLocating}
          locationError={locationError}
          isFavorite={favorites.some((f) => isSameCity(f.city, selectedCity))}
          onToggleFavorite={() => toggleFavorite(selectedCity)}
        />

        <FavoriteCities
          favorites={favorites}
          selectedCity={selectedCity}
          onSelect={handleCitySelect}
          formatTemp={formatTemp}
        />

        {isLoading && <WeatherSkeleton />}

        {!isLoading && isStale && (
          <DataStatus
            ageMinutes={weather ? ageMinutes : null}
            onRetry={refresh}
            isRetrying={isRefreshing}
          />
        )}

        {weather && (
          <>
            <WeatherAlerts weather={weather} tempUnit={tempUnit} />

            {/*
             * Below lg: one column, ordered with `order` (now, hours, charts,
             * details, forecast). From lg: two real columns; the left one stays in view
             * while the forecast scrolls. Details holds nothing focusable, so
             * tab order matches what is seen at every width.
             */}
            <div className="flex flex-col lg:grid lg:grid-cols-2 lg:gap-x-10 lg:items-start">
              <div className="contents lg:block lg:sticky lg:top-20">
                <div className="order-1">
                  <CurrentWeather
                    weather={weather}
                    tempUnit={tempUnit}
                    setTempUnit={handleTempUnitChange}
                    formatTemp={formatTemp}
                  />
                </div>
                <div className="order-3">
                  <WeatherDetails weather={weather} airQuality={airQuality} />
                </div>
              </div>

              <div className="contents lg:block">
                {/* -mt-6 cancels the section's top padding so its heading
                    lines up with the top of the current-conditions card. */}
                <div className="order-2 lg:-mt-6">
                  <HourlyForecast weather={weather} formatTemp={formatTemp} />
                </div>
                <div className="order-2">
                  <WeatherCharts weather={weather} tempUnit={tempUnit} />
                </div>
                {weather.daily && (
                  <div className="order-4">
                    <Forecast
                      weather={weather}
                      forecastDays={forecastDays}
                      setForecastDays={setForecastDays}
                      formatTemp={formatTemp}
                    />
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        <FooterInfo />
      </main>
      {cityModal}
    </div>
  );
}
