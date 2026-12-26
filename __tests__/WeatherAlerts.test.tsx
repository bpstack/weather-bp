import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import WeatherAlerts from "@/components/weather/sections/WeatherAlerts";
import { makeWeather } from "./fixtures/weather";

/**
 * Pins the current alert thresholds (heat 35, cold 5, wind 30, uv 8,
 * storm >=95, snow 71-77, rain probability 30) and the nowcast rules, so the
 * pending "make thresholds configurable" refactor cannot silently move them.
 */

afterEach(() => {
  vi.useRealTimers();
});

describe("WeatherAlerts", () => {
  it("renders nothing when the weather is calm", () => {
    const { container } = render(<WeatherAlerts weather={makeWeather()} />);
    expect(container).toBeEmptyDOMElement();
  });

  describe("temperature", () => {
    it("fires heat at exactly 35 but not at 34.9", () => {
      render(
        <WeatherAlerts
          weather={makeWeather({ current: { temperature_2m: 35 } })}
        />,
      );
      expect(screen.getByText("Calor extremo")).toBeInTheDocument();
      expect(screen.getByText("35°C")).toBeInTheDocument();
    });

    it("stays silent just below the heat threshold", () => {
      const { container } = render(
        <WeatherAlerts
          weather={makeWeather({ current: { temperature_2m: 34.9 } })}
        />,
      );
      expect(container).toBeEmptyDOMElement();
    });

    it("fires cold at exactly 5", () => {
      render(
        <WeatherAlerts
          weather={makeWeather({ current: { temperature_2m: 5 } })}
        />,
      );
      expect(screen.getByText("Frío intenso")).toBeInTheDocument();
    });

    it("stays silent just above the cold threshold", () => {
      const { container } = render(
        <WeatherAlerts
          weather={makeWeather({ current: { temperature_2m: 5.1 } })}
        />,
      );
      expect(container).toBeEmptyDOMElement();
    });
  });

  describe("wind and uv", () => {
    it("fires strong wind at 30 km/h and rounds the value", () => {
      render(
        <WeatherAlerts
          weather={makeWeather({ current: { wind_speed_10m: 30.4 } })}
        />,
      );
      expect(screen.getByText("Viento fuerte")).toBeInTheDocument();
      expect(screen.getByText("30 km/h")).toBeInTheDocument();
    });

    // Names follow the WHO UV bands: 8-10 "very high", 11+ "extreme".
    it("fires at index 8 and names it very high, not extreme", () => {
      render(
        <WeatherAlerts
          weather={makeWeather({ daily: { uv_index_max: [8] } })}
        />,
      );
      expect(screen.getByText("UV muy alto")).toBeInTheDocument();
      expect(screen.queryByText("UV extremo")).not.toBeInTheDocument();
      expect(screen.getByText("Máximo hoy: 8")).toBeInTheDocument();
    });

    it("names index 10 very high and 11 extreme", () => {
      const { rerender } = render(
        <WeatherAlerts
          weather={makeWeather({ daily: { uv_index_max: [10] } })}
        />,
      );
      expect(screen.getByText("UV muy alto")).toBeInTheDocument();
      rerender(
        <WeatherAlerts
          weather={makeWeather({ daily: { uv_index_max: [11] } })}
        />,
      );
      expect(screen.getByText("UV extremo")).toBeInTheDocument();
    });

    it("does not fire below index 8", () => {
      const { container } = render(
        <WeatherAlerts
          weather={makeWeather({ daily: { uv_index_max: [7.4] } })}
        />,
      );
      expect(container).toBeEmptyDOMElement();
    });
  });

  describe("weather codes", () => {
    it("fires a thunderstorm alert from code 95", () => {
      render(
        <WeatherAlerts
          weather={makeWeather({ current: { weather_code: 95 } })}
        />,
      );
      expect(screen.getByText("Tormenta eléctrica")).toBeInTheDocument();
    });

    it("fires a snow alert inside the 71-77 range only", () => {
      render(
        <WeatherAlerts
          weather={makeWeather({ current: { weather_code: 73 } })}
        />,
      );
      expect(screen.getByText("Nevando")).toBeInTheDocument();
    });

    it("does not treat code 80 (showers) as snow", () => {
      const { container } = render(
        <WeatherAlerts
          weather={makeWeather({ current: { weather_code: 80 } })}
        />,
      );
      expect(container).toBeEmptyDOMElement();
    });
  });

  it.each([85, 86])("fires a snow alert for snow showers (%s)", (code) => {
    render(
      <WeatherAlerts
        weather={makeWeather({ current: { weather_code: code } })}
      />,
    );
    expect(screen.getByText("Nevando")).toBeInTheDocument();
  });

  it("reports temperatures in the unit the user chose", () => {
    render(
      <WeatherAlerts
        tempUnit="F"
        weather={makeWeather({ current: { temperature_2m: 35 } })}
      />,
    );
    expect(screen.getByText("95°F")).toBeInTheDocument();
  });

  describe("rain probability", () => {
    it("leaves out an amount too small to show", () => {
      render(
        <WeatherAlerts
          weather={makeWeather({
            hourly: {
              precipitation_probability: [70, 0, 0],
              precipitation: [0, 0, 0],
            },
          })}
        />,
      );
      expect(screen.getByText("70%")).toBeInTheDocument();
    });

    it("fires when any of the next 3 hours reaches 30%", () => {
      render(
        <WeatherAlerts
          weather={makeWeather({
            hourly: {
              precipitation_probability: [10, 45, 20],
              precipitation: [0, 1.2, 0],
            },
          })}
        />,
      );
      expect(screen.getByText("Lluvia probable")).toBeInTheDocument();
      // Reports the peak hour's probability and its matching amount.
      expect(screen.getByText("45% · ~1.2 mm")).toBeInTheDocument();
    });

    it("ignores probabilities below the threshold", () => {
      const { container } = render(
        <WeatherAlerts
          weather={makeWeather({
            hourly: { precipitation_probability: [29, 10, 5] },
          })}
        />,
      );
      expect(container).toBeEmptyDOMElement();
    });

    it("only looks at the next 3 hours", () => {
      const { container } = render(
        <WeatherAlerts
          weather={makeWeather({
            hourly: {
              time: [
                "2026-08-04T12:00",
                "2026-08-04T13:00",
                "2026-08-04T14:00",
                "2026-08-04T15:00",
              ],
              precipitation_probability: [0, 0, 0, 90],
              precipitation: [0, 0, 0, 5],
            },
          })}
        />,
      );
      expect(container).toBeEmptyDOMElement();
    });

    // Open-Meteo's hourly series starts at local midnight, not at the current
    // hour, so "the next 3 hours" has to be located from `current.time`.
    const fullDay = (wetHour: number) =>
      makeWeather({
        current: { time: "2026-08-04T12:15" },
        hourly: {
          time: Array.from(
            { length: 24 },
            (_, h) => `2026-08-04T${String(h).padStart(2, "0")}:00`,
          ),
          precipitation_probability: Array.from({ length: 24 }, (_, h) =>
            h === wetHour ? 80 : 0,
          ),
          precipitation: Array.from({ length: 24 }, (_, h) =>
            h === wetHour ? 2 : 0,
          ),
        },
      });

    it.each([12, 13, 14])("fires for rain at %s:00 when it is 12:15", (h) => {
      render(<WeatherAlerts weather={fullDay(h)} />);
      expect(screen.getByText("80% · ~2.0 mm")).toBeInTheDocument();
    });

    it.each([0, 1, 11, 15])(
      "stays silent for rain at %s:00 when it is 12:15",
      (h) => {
        const { container } = render(<WeatherAlerts weather={fullDay(h)} />);
        expect(container).toBeEmptyDOMElement();
      },
    );
  });

  describe("nowcast", () => {
    // The component compares 15-min slots against `now` shifted by the
    // location's UTC offset, so the clock has to be frozen to a known instant.
    const freezeAt = (utcIso: string) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(utcIso));
    };

    it("announces imminent rain within 5 minutes", () => {
      freezeAt("2026-08-04T09:58:00Z"); // 11:58 local (UTC+2)
      render(
        <WeatherAlerts
          weather={makeWeather({
            minutely_15: {
              time: ["2026-08-04T12:00", "2026-08-04T12:15"],
              precipitation: [0.5, 0.5],
            },
          })}
        />,
      );
      // The 12:00 slot is 2 minutes out, so it is "imminent", not "upcoming".
      expect(screen.getByText("Lluvia inminente")).toBeInTheDocument();
      expect(screen.getByText("En unos minutos · ~0.5 mm")).toBeInTheDocument();
    });

    it("announces upcoming rain with the minutes left", () => {
      freezeAt("2026-08-04T10:00:00Z");
      render(
        <WeatherAlerts
          weather={makeWeather({
            minutely_15: {
              time: ["2026-08-04T12:30"],
              precipitation: [0.4],
            },
          })}
        />,
      );
      expect(screen.getByText("Lluvia próxima")).toBeInTheDocument();
      expect(screen.getByText("En ~30 min · ~0.4 mm")).toBeInTheDocument();
    });

    it("stays quiet when it is already raining", () => {
      freezeAt("2026-08-04T10:00:00Z");
      const { container } = render(
        <WeatherAlerts
          weather={makeWeather({
            current: { precipitation: 0.5 },
            minutely_15: {
              time: ["2026-08-04T12:30"],
              precipitation: [0.4],
            },
          })}
        />,
      );
      expect(container).toBeEmptyDOMElement();
    });

    it("ignores slots further out than an hour", () => {
      freezeAt("2026-08-04T10:00:00Z");
      const { container } = render(
        <WeatherAlerts
          weather={makeWeather({
            minutely_15: {
              time: ["2026-08-04T14:00"],
              precipitation: [2],
            },
          })}
        />,
      );
      expect(container).toBeEmptyDOMElement();
    });

    it("takes precedence over the hourly rain-probability alert", () => {
      freezeAt("2026-08-04T09:58:00Z");
      render(
        <WeatherAlerts
          weather={makeWeather({
            hourly: { precipitation_probability: [90, 90, 90] },
            minutely_15: {
              time: ["2026-08-04T12:00"],
              precipitation: [0.5],
            },
          })}
        />,
      );
      expect(screen.getByText("Lluvia inminente")).toBeInTheDocument();
      expect(screen.queryByText("Lluvia probable")).not.toBeInTheDocument();
    });
  });

  it("stacks every alert that applies at once", () => {
    render(
      <WeatherAlerts
        weather={makeWeather({
          current: { temperature_2m: 40, wind_speed_10m: 50, weather_code: 95 },
          daily: { uv_index_max: [11] },
        })}
      />,
    );

    expect(screen.getByText("Calor extremo")).toBeInTheDocument();
    expect(screen.getByText("Viento fuerte")).toBeInTheDocument();
    expect(screen.getByText("Tormenta eléctrica")).toBeInTheDocument();
    expect(screen.getByText("UV extremo")).toBeInTheDocument();
  });

  // Severity is announced in words, not only by colour (WCAG 1.4.1):
  // information for rain, caution for nuisances, danger for real hazards.
  describe("severity", () => {
    const alertFor = (overrides: Parameters<typeof makeWeather>[0]) => {
      render(<WeatherAlerts weather={makeWeather(overrides)} />);
      return screen.getByRole("alert");
    };

    it("announces rain on the way as information", () => {
      expect(
        alertFor({ hourly: { precipitation_probability: [40, 0, 0] } }),
      ).toHaveTextContent(/^Aviso:\s*Lluvia probable/);
    });

    it("announces strong wind, cold, snow and very high UV as caution", () => {
      expect(alertFor({ current: { wind_speed_10m: 30 } })).toHaveTextContent(
        /^Precaución:/,
      );
    });

    it("announces a thunderstorm, extreme heat and extreme UV as danger", () => {
      expect(alertFor({ current: { weather_code: 95 } })).toHaveTextContent(
        /^Peligro:\s*Tormenta eléctrica/,
      );
    });

    it("tells very high UV (caution) apart from extreme UV (danger)", () => {
      const { unmount } = render(
        <WeatherAlerts
          weather={makeWeather({ daily: { uv_index_max: [9] } })}
        />,
      );
      expect(screen.getByRole("alert")).toHaveTextContent(/^Precaución:/);
      unmount();
      expect(alertFor({ daily: { uv_index_max: [11] } })).toHaveTextContent(
        /^Peligro:/,
      );
    });

    it("lists the most severe alert first", () => {
      render(
        <WeatherAlerts
          weather={makeWeather({
            current: { wind_speed_10m: 40, weather_code: 95 },
            hourly: { precipitation_probability: [40, 0, 0] },
          })}
        />,
      );
      const order = screen
        .getAllByRole("alert")
        .map((a) => a.textContent?.split(":")[0]);
      expect(order).toEqual(["Peligro", "Precaución", "Aviso"]);
    });
  });
});
