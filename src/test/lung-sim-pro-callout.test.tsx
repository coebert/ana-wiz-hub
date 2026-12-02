import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LungSimProCallout } from "@/components/topic/LungSimProCallout";
import { isNativeApp } from "@/lib/native-platform";

vi.mock("@/lib/native-platform", () => ({ isNativeApp: vi.fn() }));
afterEach(cleanup);

describe("Lung Sim Pro lesson callout", () => {
  it("offers the verified App Store listing without hiding the referring origin", () => {
    vi.mocked(isNativeApp).mockReturnValue(false);
    render(<LungSimProCallout />);
    const link = screen.getByRole("link", { name: /View Lung Sim Pro on the App Store/ });
    expect(link.getAttribute("href")).toBe(
      "https://apps.apple.com/gb/app/lung-sim-pro/id6829721030"
    );
    expect(link.getAttribute("rel")).toBe("noopener");
    expect(link.getAttribute("referrerpolicy")).toBe("strict-origin-when-cross-origin");
    expect(screen.getByText(/For education only/)).toBeTruthy();
  });

  it("does not appear in the installed app", () => {
    vi.mocked(isNativeApp).mockReturnValue(true);
    render(<LungSimProCallout />);
    expect(screen.queryByRole("link")).toBeNull();
  });
});
