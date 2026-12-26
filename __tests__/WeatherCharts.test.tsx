import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import WeatherCharts from "@/components/weather/sections/WeatherCharts";
import { makeWeather } from "./fixtures/weather";

const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("WeatherCharts", () => {
  it("can be read hour by hour with the keyboard", () => {
    render(<WeatherCharts weather={makeWeather()} tempUnit="C" />);
    const chart = screen.getByRole("slider", {
      name: "Temperatura, próximas 24 horas",
    });
    fireEvent.keyDown(chart, { key: "End" });
    expect(chart).toHaveAttribute(
      "aria-valuetext",
      "mar 4, 14:00, Temperatura 24°",
    );
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(chart).toHaveAttribute(
      "aria-valuetext",
      "mar 4, 13:00, Temperatura 23°",
    );
  });

  it("offers every value as a table", () => {
    render(<WeatherCharts weather={makeWeather()} tempUnit="C" />);
    press("Viento");
    press("Ver como tabla");
    const table = within(screen.getByRole("table"));
    expect(
      table.getByRole("columnheader", { name: "Ráfagas" }),
    ).toBeInTheDocument();
    expect(table.getAllByRole("cell", { name: "15 km/h" })).toHaveLength(3);
  });

  it("says there is no rain instead of drawing an empty chart", () => {
    render(<WeatherCharts weather={makeWeather()} tempUnit="C" />);
    press("Lluvia");
    expect(
      screen.getByText("Sin lluvia prevista en las próximas 24 horas"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });

  it("does not call missing data dry weather", () => {
    render(
      <WeatherCharts
        weather={makeWeather({ hourly: { precipitation: [null, null, null] } })}
        tempUnit="C"
      />,
    );
    press("Lluvia");
    expect(
      screen.getByText("No hay datos para este periodo"),
    ).toBeInTheDocument();
  });
});
