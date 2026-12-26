import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import HourlyDetailModal from "@/components/weather/sections/HourlyDetailModal";
import { makeWeather } from "./fixtures/weather";

function renderModal(
  hourly: NonNullable<Parameters<typeof makeWeather>[0]>["hourly"],
) {
  return render(
    <HourlyDetailModal
      weather={makeWeather({ hourly })}
      hourIndex={0}
      formatTemp={(t) => (t === null ? "-" : String(t))}
      onClose={() => {}}
    />,
  );
}

describe("HourlyDetailModal", () => {
  it("points the arrow where the wind blows to and labels where it comes from", () => {
    renderModal({ wind_direction_10m: [0, 0, 0] });
    // A north wind blows south: an upward arrow turned half a circle.
    const arrow = screen.getByText("N").querySelector("svg");
    expect(arrow?.style.transform).toBe("rotate(180deg)");
  });

  it("shows a dash, not 0, for readings the model does not have", () => {
    renderModal({ wind_gusts_10m: [null, null, null] });
    expect(screen.getByText("Ráfagas").nextSibling).toHaveTextContent(/^-$/);
  });
});
