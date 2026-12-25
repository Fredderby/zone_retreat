// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AttendeeOnSiteToggle } from "../../components/features/registrations/event-registration-form";

describe("AttendeeOnSiteToggle", () => {
  it("shows green On when attendee on-site is enabled", () => {
    const { container } = render(<AttendeeOnSiteToggle checked onChange={vi.fn()} />);
    const toggle = screen.getByRole("switch", { name: "Attendee on-site" });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText("On")).toBeTruthy();
    expect(screen.getByText("Verify in-person attendance immediately")).toBeTruthy();
    expect(container.querySelector(".bg-emerald-500")).toBeTruthy();
    expect(container.querySelector(".bg-red-500")).toBeFalsy();
  });

  it("shows red Off and normal registration when disabled, then requests on", () => {
    const onChange = vi.fn();
    const { container } = render(<AttendeeOnSiteToggle checked={false} onChange={onChange} />);
    const toggle = screen.getByRole("switch", { name: "Attendee on-site" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText("Off")).toBeTruthy();
    expect(screen.getByText("Register normally; verification remains pending")).toBeTruthy();
    expect(container.querySelector(".bg-red-500")).toBeTruthy();
    expect(container.querySelector(".bg-emerald-500")).toBeFalsy();
    fireEvent.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("reflects the global status read-only for non-Super-Admin accounts", () => {
    const onChange = vi.fn();
    render(<AttendeeOnSiteToggle checked onChange={onChange} canToggle={false} />);
    const toggle = screen.getByRole("switch", { name: "Attendee on-site" }) as HTMLButtonElement;
    expect(toggle.disabled).toBe(true);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText("On")).toBeTruthy();
    expect(screen.getByText("On-site registration is enabled by the Super Admin — in-person attendance is verified immediately")).toBeTruthy();
    fireEvent.click(toggle);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows off read-only for non-Super-Admin accounts when globally disabled", () => {
    render(<AttendeeOnSiteToggle checked={false} onChange={vi.fn()} canToggle={false} />);
    const toggle = screen.getByRole("switch", { name: "Attendee on-site" }) as HTMLButtonElement;
    expect(toggle.disabled).toBe(true);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText("On-site registration is off — controlled by the Super Admin")).toBeTruthy();
  });

  it("is disabled and locked by the Super Admin when verification is locked", () => {
    const onChange = vi.fn();
    render(<AttendeeOnSiteToggle checked onChange={onChange} locked />);
    const toggle = screen.getByRole("switch", { name: "Attendee on-site" }) as HTMLButtonElement;
    expect(toggle.disabled).toBe(true);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText("Locked")).toBeTruthy();
    expect(screen.getByText("Verification locked by Super Admin — registrations stay pending")).toBeTruthy();
    fireEvent.click(toggle);
    expect(onChange).not.toHaveBeenCalled();
  });
});
