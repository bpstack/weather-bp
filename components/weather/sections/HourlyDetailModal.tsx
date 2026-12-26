"use client";

import { useEffect, useRef } from "react";
import {
  Droplets,
  Wind,
  CloudRain,
  Cloud,
  Thermometer,
  X,
  Navigation2,
} from "lucide-react";
import { WeatherData } from "@/app/weather/services/weather-service";
import {
  formatValue,
  isNightAt,
  parseLocalDate,
} from "@/app/weather/services/weather-utils";
import { WeatherIcon } from "@/components/weather/icons/WeatherIcon";

interface HourlyDetailModalProps {
  weather: WeatherData;
  hourIndex: number;
  formatTemp: (temp: number | null) => string;
  onClose: () => void;
}

const WIND_DIRS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
function windDirection(degrees: number | null): string {
  if (degrees === null || degrees === undefined) return "-";
  return WIND_DIRS[Math.round(degrees / 45) % 8];
}

export default function HourlyDetailModal({
  weather,
  hourIndex,
  formatTemp,
  onClose,
}: HourlyDetailModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const hourly = weather.hourly;
  const timeStr = hourly.time[hourIndex] ?? "";
  const date = timeStr ? parseLocalDate(timeStr.slice(0, 10)) : null;

  const night = timeStr ? isNightAt(timeStr, weather) : false;

  const hourStr = timeStr.slice(11, 16) || "-";
  const dateStr = date
    ? date.toLocaleDateString("es-ES", {
        weekday: "short",
        day: "numeric",
        month: "short",
      })
    : "-";

  const windDeg = hourly.wind_direction_10m[hourIndex];
  const windDir = windDirection(windDeg);
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    el.style.transform = "translateY(100%)";
    requestAnimationFrame(() => {
      setTimeout(() => {
        el.style.transform = "";
        el.classList.add("wx-sheet");
      }, 16);
    });
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const details = [
    {
      icon: Thermometer,
      label: "Temperatura",
      value: `${formatTemp(hourly.temperature_2m[hourIndex])}°`,
      colorClass: "text-text-tertiary",
    },
    {
      icon: Thermometer,
      label: "Sensación",
      value: `${formatTemp(hourly.apparent_temperature[hourIndex])}°`,
      colorClass: "text-text-tertiary",
    },
    {
      icon: Droplets,
      label: "Humedad",
      value: formatValue(hourly.relative_humidity_2m[hourIndex], "%"),
      colorClass: "text-rain",
    },
    {
      icon: Cloud,
      label: "Nubes",
      value: formatValue(hourly.cloud_cover[hourIndex], "%"),
      colorClass: "text-text-tertiary",
    },
    {
      icon: Wind,
      label: "Viento",
      value: formatValue(hourly.wind_speed_10m[hourIndex], " km/h"),
      colorClass: "text-text-tertiary",
      extra: windDeg != null && (
        <span className="inline-flex items-center gap-0.5 text-xs text-text-tertiary ml-1">
          {/* The data says where the wind comes from, and so does the label;
              the arrow points where it blows to. */}
          <Navigation2
            className="w-3 h-3"
            style={{ transform: `rotate(${windDeg + 180}deg)` }}
          />
          {windDir}
        </span>
      ),
    },
    {
      icon: Wind,
      label: "Ráfagas",
      value: formatValue(hourly.wind_gusts_10m[hourIndex], " km/h"),
      colorClass: "text-text-tertiary",
    },
    {
      icon: CloudRain,
      label: "Precipitación",
      value: formatValue(hourly.precipitation[hourIndex], " mm", false),
      colorClass: "text-rain",
    },
    {
      icon: Droplets,
      label: "Prob. lluvia",
      value: formatValue(hourly.precipitation_probability[hourIndex], "%"),
      colorClass: "text-rain",
    },
  ];

  const weatherCode = hourly.weather_code[hourIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm cursor-default"
        role="button"
        tabIndex={-1}
        aria-label="Cerrar modal"
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className="relative bg-layer-1 w-full max-w-lg mx-auto rounded-t-[28px] sm:rounded-[22px] flex flex-col shadow-2xl max-h-[90vh] sm:max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grabber — solo móvil */}
        <div className="sm:hidden flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-[38px] h-[5px] rounded-full bg-layer-3" />
        </div>

        {/* Fixed header */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-border-subtle flex-shrink-0">
          <div>
            <p className="text-lg font-semibold text-text-primary">{hourStr}</p>
            <p className="text-sm text-text-tertiary">
              {dateStr} · Detalle por hora
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-layer-2 transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5 text-text-tertiary" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Hero */}
          <div className="flex flex-col items-center py-5 gap-2">
            <WeatherIcon
              code={weatherCode ?? undefined}
              night={night}
              size={84}
            />
            <p
              className="font-extralight text-text-primary"
              style={{ fontSize: 52, letterSpacing: "-0.03em", lineHeight: 1 }}
            >
              {formatTemp(hourly.temperature_2m[hourIndex])}°
            </p>
            <p className="text-sm text-text-secondary">
              Sensación {formatTemp(hourly.apparent_temperature[hourIndex])}°
            </p>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-3">
            {details.map((d) => {
              const Icon = d.icon;
              return (
                <div
                  key={d.label}
                  className="glass-card p-3 flex items-center gap-3"
                  style={{ borderRadius: 16 }}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${d.colorClass}`} />
                  <div className="min-w-0">
                    <p className="text-xs text-text-tertiary">{d.label}</p>
                    <p className="text-[15px] font-medium text-text-primary flex items-center gap-1 flex-wrap">
                      {d.value}
                      {d.extra}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
