import { describe, it, expect } from "vitest";
import {
  formatOffsetDiff,
  formatValue,
  getDataAgeMinutes,
  getSunTimes,
  isNightAt,
  isNightTime,
  getWeatherBackground,
  getWeatherInfo,
} from "@/app/weather/services/weather-utils";
import type { WeatherData } from "@/app/weather/services/weather-service";
import { makeWeather } from "./fixtures/weather";

/** Simulates an API response that omits is_day, which the fixture always sets. */
function withoutIsDay(weather: WeatherData): WeatherData {
  const current = { ...weather.current } as Partial<WeatherData["current"]>;
  delete current.is_day;
  return { ...weather, current } as WeatherData;
}

describe("isNightTime", () => {
  it("trusts the API is_day flag over the clock", () => {
    // Noon, but the API says it is night (polar night, bad clock…).
    const weather = makeWeather({
      current: { is_day: 0, time: "2026-08-04T12:00" },
    });
    expect(isNightTime(weather)).toBe(true);
  });

  it("reports day when is_day is 1", () => {
    expect(isNightTime(makeWeather({ current: { is_day: 1 } }))).toBe(false);
  });

  it("falls back to sunrise/sunset when is_day is absent", () => {
    const atHour = (hour: string) =>
      withoutIsDay(
        makeWeather({
          current: { time: `2026-08-04T${hour}:00` },
          daily: {
            sunrise: ["2026-08-04T07:10"],
            sunset: ["2026-08-04T21:20"],
          },
        }),
      );

    expect(isNightTime(atHour("05"))).toBe(true); // before sunrise
    expect(isNightTime(atHour("12"))).toBe(false); // midday
    expect(isNightTime(atHour("22"))).toBe(true); // after sunset
  });

  it("uses 07:00-20:00 defaults when sunrise/sunset are missing", () => {
    const atHour = (hour: string) =>
      withoutIsDay(
        makeWeather({
          current: { time: `2026-08-04T${hour}:00` },
          daily: { sunrise: [], sunset: [] },
        }),
      );

    expect(isNightTime(atHour("06"))).toBe(true);
    expect(isNightTime(atHour("07"))).toBe(false);
    expect(isNightTime(atHour("20"))).toBe(true);
  });
});

describe("isNightAt", () => {
  // Sydney, 2 Nov 2026: sunrise 05:54, sunset 19:23 (Open-Meteo, live).
  const sydney = makeWeather({
    daily: {
      time: ["2026-11-02"],
      sunrise: ["2026-11-02T05:54"],
      sunset: ["2026-11-02T19:23"],
    },
  });

  it("follows that day's sunrise and sunset, not a fixed clock", () => {
    expect(isNightAt("2026-11-02T05:00", sydney)).toBe(true);
    expect(isNightAt("2026-11-02T06:00", sydney)).toBe(false); // after sunrise
    expect(isNightAt("2026-11-02T19:00", sydney)).toBe(false);
    expect(isNightAt("2026-11-02T20:00", sydney)).toBe(true); // after sunset
  });

  it("falls back to 07:00-21:00 for a day with no sunrise or sunset", () => {
    expect(isNightAt("2026-11-09T06:00", sydney)).toBe(true);
    expect(isNightAt("2026-11-09T12:00", sydney)).toBe(false);
    expect(isNightAt("2026-11-09T21:00", sydney)).toBe(true);
  });
});

// Shapes seen live on 26 Dec 2026: Longyearbyen (polar night) and McMurdo
// (midnight sun), where Open-Meteo answers with 00:00 times.
describe("polar days", () => {
  const night = makeWeather({
    daily: {
      time: ["2026-12-26"],
      sunrise: ["2026-12-26T00:00"],
      sunset: ["2026-12-26T00:00"],
      daylight_duration: [0],
    },
  });
  const sun = makeWeather({
    daily: {
      time: ["2026-12-27"],
      sunrise: ["2026-12-27T00:00"],
      sunset: ["2026-12-28T00:00"],
      daylight_duration: [86400],
    },
  });

  it("does not show 00:00 as a real sunrise or sunset", () => {
    expect(getSunTimes(night, 0)).toEqual({ sunrise: "No sale", sunset: "-" });
    expect(getSunTimes(sun, 0)).toEqual({ sunrise: "-", sunset: "No se pone" });
  });

  it("is night or day around the clock", () => {
    expect(isNightAt("2026-12-26T12:00", night)).toBe(true);
    expect(isNightAt("2026-12-27T03:00", sun)).toBe(false);
  });
});

describe("getSunTimes", () => {
  it("shows the city's own clock times, and a dash when missing", () => {
    expect(getSunTimes(makeWeather(), 0)).toEqual({
      sunrise: "07:10",
      sunset: "21:20",
    });
    expect(getSunTimes(makeWeather(), 5)).toEqual({
      sunrise: "-",
      sunset: "-",
    });
  });
});

describe("formatOffsetDiff", () => {
  it.each([
    [0, null],
    [4.5 * 3600, "+4:30 h"], // Delhi seen from Madrid in winter
    [5.75 * 3600, "+5:45 h"], // Kathmandu seen from London
    [-3.5 * 3600, "-3:30 h"],
    [-6 * 3600, "-6 h"],
  ])("formats %s seconds as %s", (seconds, expected) => {
    expect(formatOffsetDiff(seconds)).toBe(expected);
  });
});

describe("formatValue", () => {
  it("tells a real 0 from a missing reading", () => {
    expect(formatValue(0, " mm")).toBe("0 mm");
    expect(formatValue(null, " mm")).toBe("-");
    expect(formatValue(undefined, "%")).toBe("-");
  });
});

describe("getDataAgeMinutes", () => {
  it("accounts for the city's own time zone", () => {
    // 12:00 at UTC+2 is 10:00Z.
    const now = Date.parse("2026-08-04T10:50:00Z");
    expect(getDataAgeMinutes(makeWeather(), now)).toBe(50);
  });
});

describe("getWeatherBackground", () => {
  it("returns a different gradient per theme for the same condition", () => {
    const light = getWeatherBackground("rain", false);
    const dark = getWeatherBackground("rain", true);

    expect(light).toContain("linear-gradient");
    expect(light).not.toBe(dark);
  });

  it("falls back to the cloudy palette for an unknown condition", () => {
    expect(getWeatherBackground("not-a-condition", false)).toBe(
      getWeatherBackground("cloudy", false),
    );
  });

  it("emits no literal 'undefined' in the gradient", () => {
    for (const key of ["clear-day", "thunder", "snow", "fog", "nonsense"]) {
      for (const dark of [true, false]) {
        expect(getWeatherBackground(key, dark)).not.toContain("undefined");
      }
    }
  });
});

describe("getWeatherInfo", () => {
  it("labels a null code as unknown instead of throwing", () => {
    expect(getWeatherInfo(null).text).toBe("Desconocido");
  });

  it("calls WMO 77 snow grains, not hail", () => {
    expect(getWeatherInfo(77).text).toBe("Nieve granulada");
  });

  it("maps the clear-sky code", () => {
    expect(getWeatherInfo(0).text).toBe("Despejado");
  });

  it("always returns text, color and bg", () => {
    for (const code of [0, 1, 2, 3, 45, 61, 71, 95, 99, 12345]) {
      const info = getWeatherInfo(code);
      expect(info.text).toBeTruthy();
      expect(info.color).toBeTruthy();
      expect(info.bg).toBeTruthy();
    }
  });
});
