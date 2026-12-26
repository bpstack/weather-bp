import { MapPin, Navigation, Loader2 } from "lucide-react";
import type { WeatherData } from "./weather-service";

export const icons = { MapPin, Navigation, Loader2 };

/**
 * Parses an Open-Meteo date ("2026-11-02") as local midnight. `new Date()` on
 * a date-only string means UTC midnight, which is still the previous day for
 * anyone west of UTC.
 */
export function parseLocalDate(date: string): Date {
  return new Date(`${date}T00:00`);
}

const DAY_SECONDS = 86_400;

/**
 * Sunrise and sunset as shown to the user. Open-Meteo reports polar night and
 * midnight sun as 00:00 times, which would read as real ones; the daylight
 * duration tells them apart. Times are sliced, not parsed: they are already
 * local to the city, and Date would apply the device's own DST gaps.
 */
export function getSunTimes(
  weather: WeatherData,
  day: number,
): { sunrise: string; sunset: string } {
  const daylight = weather.daily.daylight_duration[day];
  if (daylight === 0) return { sunrise: "No sale", sunset: "-" };
  if (daylight === DAY_SECONDS) return { sunrise: "-", sunset: "No se pone" };
  return {
    sunrise: weather.daily.sunrise[day]?.slice(11, 16) || "-",
    sunset: weather.daily.sunset[day]?.slice(11, 16) || "-",
  };
}

/** A reading with its unit, or "-" when the model has no value for it. */
export function formatValue(
  value: number | null | undefined,
  unit = "",
  round = true,
): string {
  if (value === null || value === undefined) return "-";
  return `${round ? Math.round(value) : value}${unit}`;
}

/** Minutes since the forecast's "current" slot, whatever the device's zone. */
export function getDataAgeMinutes(weather: WeatherData, now: number): number {
  const observed =
    Date.parse(`${weather.current.time}:00Z`) -
    weather.utc_offset_seconds * 1000;
  return Math.max(0, Math.floor((now - observed) / 60_000));
}

/**
 * Time difference between two UTC offsets, or null when there is none. Keeps
 * the minutes: India is +4:30 from Madrid in winter, not +5.
 */
export function formatOffsetDiff(diffSeconds: number): string | null {
  const total = Math.round(Math.abs(diffSeconds) / 60);
  if (total === 0) return null;
  const minutes = total % 60;
  const sign = diffSeconds > 0 ? "+" : "-";
  const tail = minutes ? `:${String(minutes).padStart(2, "0")}` : "";
  return `${sign}${Math.floor(total / 60)}${tail} h`;
}

/**
 * Whether a local hour ("2026-11-02T06:00") falls outside that day's daylight,
 * using the forecast's own sunrise/sunset. Both share Open-Meteo's local ISO
 * format, so string comparison is chronological. Falls back to 07:00–21:00
 * when the day has no sunrise/sunset (polar day/night, missing data).
 */
export function isNightAt(time: string, weather: WeatherData): boolean {
  const day = weather.daily.time.indexOf(time.slice(0, 10));
  const daylight = weather.daily.daylight_duration[day];
  if (daylight === 0) return true;
  if (daylight === DAY_SECONDS) return false;
  const sunrise = day >= 0 ? weather.daily.sunrise[day] : null;
  const sunset = day >= 0 ? weather.daily.sunset[day] : null;
  if (sunrise && sunset) return time < sunrise || time >= sunset;
  const hour = parseInt(time.slice(11, 13), 10);
  return hour < 7 || hour >= 21;
}

export function isNightTime(weather: WeatherData): boolean {
  // Prefer the API's is_day flag (handles polar day/night, DST, etc.);
  // fall back to sunrise/sunset comparison when it is unavailable.
  if (typeof weather.current.is_day === "number") {
    return weather.current.is_day === 0;
  }
  const hour = parseInt(weather.current.time.slice(11, 13), 10);
  const sunrise = weather.daily.sunrise?.[0];
  const sunset = weather.daily.sunset?.[0];
  const sunriseH = sunrise ? parseInt(sunrise.slice(11, 13), 10) : 7;
  const sunsetH = sunset ? parseInt(sunset.slice(11, 13), 10) : 20;
  return hour < sunriseH || hour >= sunsetH;
}

// ── Dynamic background palette (from design reference) ────────────────
type ThemeColors = {
  light: [string, string, string];
  dark: [string, string, string];
  glow: string;
};

const WX_THEME: Record<string, ThemeColors> = {
  "clear-day": {
    light: ["#FFF6E3", "#FDE7C2", "#FAD9F0"],
    dark: ["#1B2233", "#241F33", "#2A2436"],
    glow: "#F7B733",
  },
  "partly-day": {
    light: ["#F2F7FF", "#E6EEFA", "#FBEFD9"],
    dark: ["#161E2E", "#1C2336", "#23283A"],
    glow: "#7FB2F0",
  },
  cloudy: {
    light: ["#F4F6FA", "#E8ECF3", "#DEE3EC"],
    dark: ["#16181F", "#1B1E27", "#212530"],
    glow: "#9AA6BC",
  },
  fog: {
    light: ["#F1F3F6", "#E5E9EF", "#DADFE7"],
    dark: ["#15171C", "#1A1D24", "#1F232B"],
    glow: "#AEB7C7",
  },
  drizzle: {
    light: ["#EEF5FC", "#DFEBF7", "#D2E3F2"],
    dark: ["#121821", "#16202D", "#1B2735"],
    glow: "#5FA8E8",
  },
  rain: {
    light: ["#E9F1F9", "#D6E5F2", "#C4D8EC"],
    dark: ["#0F151E", "#131D29", "#172534"],
    glow: "#4F9BE6",
  },
  snow: {
    light: ["#F3F8FC", "#E6F0F8", "#DCEAF5"],
    dark: ["#13181F", "#181F28", "#1D2733"],
    glow: "#BcdcF5",
  },
  thunder: {
    light: ["#F0EEF7", "#E2DEF0", "#D8D2EC"],
    dark: ["#16141F", "#1B1826", "#211C30"],
    glow: "#9B7BE0",
  },
  "clear-night": {
    light: ["#EDF1FA", "#E2E8F5", "#D8DFF0"],
    dark: ["#0E1320", "#12172A", "#171C33"],
    glow: "#5B6CC0",
  },
  "partly-night": {
    light: ["#EDF1FA", "#E2E8F5", "#D8DFF0"],
    dark: ["#0E1320", "#12172A", "#171C33"],
    glow: "#5B6CC0",
  },
};

export function getWeatherBackground(
  conditionKey: string,
  isDark: boolean,
): string {
  const t = WX_THEME[conditionKey] ?? WX_THEME["cloudy"];
  const mode = isDark ? "dark" : "light";
  const [a, b, c] = t[mode];
  const opacity = isDark ? "30" : "55";
  return (
    `radial-gradient(125% 78% at 82% -12%, ${t.glow}${opacity}, transparent 58%), ` +
    `linear-gradient(168deg, ${a} 0%, ${b} 52%, ${c} 100%)`
  );
}

export const getWeatherInfo = (
  code: number | null,
): { text: string; color: string; bg: string } => {
  if (code === null || code === undefined) {
    return {
      text: "Desconocido",
      color: "text-gray-500",
      bg: "from-gray-50 to-gray-100",
    };
  }

  if (code === 0)
    return {
      text: "Despejado",
      color: "text-amber-600",
      bg: "from-amber-100/80 to-orange-100/60",
    };
  if (code === 1)
    return {
      text: "Principalmente despejado",
      color: "text-amber-600",
      bg: "from-amber-100/70 to-yellow-100/50",
    };
  if (code === 2)
    return {
      text: "Parcialmente nublado",
      color: "text-sky-600",
      bg: "from-sky-100/60 to-slate-100/40",
    };
  if (code === 3)
    return {
      text: "Nublado",
      color: "text-slate-600",
      bg: "from-slate-100/70 to-slate-200/50",
    };

  if (code === 45)
    return {
      text: "Niebla",
      color: "text-slate-500",
      bg: "from-slate-200/60 to-slate-100/40",
    };
  if (code === 48)
    return {
      text: "Niebla con escarcha",
      color: "text-slate-500",
      bg: "from-slate-200/70 to-cyan-100/30",
    };

  if (code === 51)
    return {
      text: "Llovizna ligera",
      color: "text-sky-500 dark:text-sky-400",
      bg: "from-sky-100/60 to-blue-100/40",
    };
  if (code === 53)
    return {
      text: "Llovizna moderada",
      color: "text-sky-600 dark:text-sky-400",
      bg: "from-sky-100/70 to-blue-100/50",
    };
  if (code === 55)
    return {
      text: "Llovizna intensa",
      color: "text-blue-600 dark:text-sky-400",
      bg: "from-blue-100/70 to-sky-100/50",
    };
  if (code === 56)
    return {
      text: "Llovizna helada ligera",
      color: "text-sky-500 dark:text-sky-400",
      bg: "from-sky-100/60 to-cyan-100/40",
    };
  if (code === 57)
    return {
      text: "Llovizna helada intensa",
      color: "text-blue-600 dark:text-sky-400",
      bg: "from-blue-100/70 to-cyan-100/50",
    };

  if (code === 61)
    return {
      text: "Lluvia ligera",
      color: "text-blue-600 dark:text-sky-400",
      bg: "from-blue-100/70 to-sky-100/50",
    };
  if (code === 63)
    return {
      text: "Lluvia moderada",
      color: "text-blue-600 dark:text-sky-400",
      bg: "from-blue-200/70 to-blue-100/50",
    };
  if (code === 65)
    return {
      text: "Lluvia intensa",
      color: "text-blue-700 dark:text-sky-400",
      bg: "from-blue-200/80 to-slate-200/50",
    };
  if (code === 66)
    return {
      text: "Lluvia helada ligera",
      color: "text-blue-600 dark:text-sky-400",
      bg: "from-blue-100/70 to-cyan-100/50",
    };
  if (code === 67)
    return {
      text: "Lluvia helada intensa",
      color: "text-blue-700 dark:text-sky-400",
      bg: "from-blue-200/80 to-cyan-100/50",
    };

  if (code === 71)
    return {
      text: "Nevada ligera",
      color: "text-cyan-600 dark:text-sky-300",
      bg: "from-cyan-100/60 to-sky-100/40",
    };
  if (code === 73)
    return {
      text: "Nevada moderada",
      color: "text-cyan-600 dark:text-sky-300",
      bg: "from-cyan-100/70 to-blue-100/50",
    };
  if (code === 75)
    return {
      text: "Nevada intensa",
      color: "text-cyan-700 dark:text-sky-300",
      bg: "from-cyan-200/70 to-blue-100/50",
    };
  if (code === 77)
    return {
      text: "Nieve granulada",
      color: "text-cyan-600 dark:text-sky-300",
      bg: "from-slate-200/60 to-cyan-100/40",
    };

  if (code === 80)
    return {
      text: "Chubascos ligeros",
      color: "text-blue-600 dark:text-sky-400",
      bg: "from-blue-100/70 to-sky-100/50",
    };
  if (code === 81)
    return {
      text: "Chubascos moderados",
      color: "text-blue-600 dark:text-sky-400",
      bg: "from-blue-200/70 to-sky-100/50",
    };
  if (code === 82)
    return {
      text: "Chubascos intensos",
      color: "text-blue-700 dark:text-sky-400",
      bg: "from-blue-200/80 to-slate-200/50",
    };
  if (code === 85)
    return {
      text: "Chubascos de nieve ligeros",
      color: "text-cyan-600 dark:text-sky-300",
      bg: "from-cyan-100/70 to-blue-100/50",
    };
  if (code === 86)
    return {
      text: "Chubascos de nieve intensos",
      color: "text-cyan-700 dark:text-sky-300",
      bg: "from-cyan-200/70 to-blue-100/50",
    };

  if (code === 95)
    return {
      text: "Tormenta y lluvia",
      color: "text-violet-600 dark:text-violet-400",
      bg: "from-violet-100/70 to-slate-200/50",
    };
  if (code === 96)
    return {
      text: "Tormenta, lluvia y granizo ligero",
      color: "text-violet-700 dark:text-violet-400",
      bg: "from-violet-200/70 to-slate-200/50",
    };
  if (code === 99)
    return {
      text: "Tormenta, lluvia y granizo intenso",
      color: "text-purple-700 dark:text-violet-400",
      bg: "from-purple-200/70 to-slate-200/50",
    };

  return {
    text: "Desconocido",
    color: "text-gray-500",
    bg: "from-gray-50 to-gray-100",
  };
};
