import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import InstallPrompt from "@/app/components/InstallPrompt";

function offerInstall() {
  const event = Object.assign(
    new Event("beforeinstallprompt", { cancelable: true }),
    {
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome: "dismissed" as const }),
    },
  );
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
}

const button = () => screen.queryByRole("button", { name: "Instalar app" });

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

afterEach(() => {
  act(() => {
    window.dispatchEvent(new Event("appinstalled"));
  });
  vi.unstubAllGlobals();
});

describe("InstallPrompt", () => {
  it("is hidden while the browser cannot install the app", () => {
    render(<InstallPrompt />);
    expect(button()).not.toBeInTheDocument();
  });

  it("works when the browser offers it before the footer is mounted", async () => {
    const event = offerInstall();
    render(<InstallPrompt />);
    await act(async () => {
      fireEvent.click(button()!);
    });
    expect(event.prompt).toHaveBeenCalledOnce();
  });

  it("goes away once the app is installed", () => {
    render(<InstallPrompt />);
    offerInstall();
    expect(button()).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(button()).not.toBeInTheDocument();
  });
});
