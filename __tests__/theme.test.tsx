import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { THEME_SCRIPT, THEME_STORAGE_KEY } from "@/components/ui/theme-script";

let systemListener: (e: { matches: boolean }) => void = () => {};

function stubSystem(dark: boolean) {
  vi.stubGlobal("matchMedia", () => ({
    matches: dark,
    addEventListener: (_: string, cb: typeof systemListener) => {
      systemListener = cb;
    },
  }));
}

const isDark = () => document.documentElement.classList.contains("dark");

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("theme before the first paint", () => {
  it.each([
    [null, true, true],
    [null, false, false],
    ["light", true, false],
    ["dark", false, true],
  ])("stored %s with system dark=%s gives dark=%s", (stored, system, dark) => {
    if (stored) localStorage.setItem(THEME_STORAGE_KEY, stored);
    stubSystem(system);
    new Function(THEME_SCRIPT)();
    expect(isDark()).toBe(dark);
  });
});

describe("ThemeToggle", () => {
  it("follows every system change until the user chooses", async () => {
    stubSystem(false);
    const { ThemeToggle } = await import("@/components/ui/ThemeToggle");
    render(<ThemeToggle />);

    act(() => systemListener({ matches: true }));
    expect(isDark()).toBe(true);
    act(() => systemListener({ matches: false }));
    expect(isDark()).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Cambiar tema" }));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    act(() => systemListener({ matches: false }));
    expect(isDark()).toBe(true);
  });
});
