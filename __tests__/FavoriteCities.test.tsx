import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import FavoriteCities from "@/components/weather/sections/FavoriteCities";

const city = (id: number, name: string, latitude: number) => ({
  city: {
    id,
    name,
    latitude,
    longitude: 0,
    country: "España",
    country_code: "ES",
  },
  temperature: 10,
});
const favorites = [city(1, "Madrid", 40), city(2, "Oviedo", 43)];

/** Lays the list out as if its content were `content` px in a 300 px box. */
function renderScrolled(content: number, scrollLeft: number) {
  render(
    <FavoriteCities
      favorites={favorites}
      selectedCity={favorites[0].city}
      onSelect={() => {}}
      formatTemp={String}
    />,
  );
  const list = screen.getByRole("list");
  Object.defineProperties(list, {
    clientWidth: { value: 300 },
    scrollWidth: { value: content },
  });
  list.scrollLeft = scrollLeft;
  fireEvent.scroll(list);
  return [
    list.style.getPropertyValue("--fade-left"),
    list.style.getPropertyValue("--fade-right"),
  ];
}

describe("FavoriteCities edges", () => {
  it("does not fade anything when every city fits", () => {
    expect(renderScrolled(300, 0)).toEqual(["0px", "0px"]);
  });

  it.each([
    ["the right one at the start", 0, "0px", "28px"],
    ["both in the middle", 100, "28px", "28px"],
    ["the left one at the end", 300, "28px", "0px"],
  ])("fades %s", (_, scrollLeft, left, right) => {
    expect(renderScrolled(600, scrollLeft)).toEqual([left, right]);
  });
});
