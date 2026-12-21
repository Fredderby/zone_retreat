// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DietCards } from "../../components/features/diet/diet-table";

type Row = Parameters<typeof DietCards>[0]["rows"][number];

const rows: Row[] = [
  {
    id: "diet-1",
    registrationCode: "DR26-0001",
    fullNameRaw: "Ama Serwaa Mensah",
    contactRaw: "024 123 4567",
    gender: "FEMALE",
    localAssemblyRaw: "Abeka Lapaz",
    districtRaw: "Accra",
    regionGroupRaw: "Greater Accra",
    allergiesStatus: "REPORTED",
    allergensSpecified: "Peanuts",
    avoidanceStatus: "UNKNOWN",
    avoidancesRaw: "",
    avoidancesSpecified: "",
    accommodationStatus: "NONE_REPORTED",
    accommodationDetails: null,
    assistanceStatus: "REPORTED",
    assistanceDetails: "Wheelchair-accessible seating and a helper for the welcome desk",
  },
];

describe("DietCards", () => {
  it("shows identity, welfare statuses and details without a wide table", () => {
    const { container } = render(<DietCards rows={rows} expanded={null} onToggle={vi.fn()} />);
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".executive-table-wrap")).toBeNull();
    expect(screen.getByLabelText("Dietary requirements as cards")).toBeTruthy();
    expect(screen.getByText("Ama Serwaa Mensah")).toBeTruthy();
    expect(screen.getByText("DR26-0001")).toBeTruthy();
    expect(screen.getByText("024 123 4567")).toBeTruthy();
    expect(screen.getByText("FEMALE")).toBeTruthy();
    expect(screen.getByText("Abeka Lapaz")).toBeTruthy();
    expect(screen.getByText("Accra")).toBeTruthy();
    expect(screen.getByText("Greater Accra")).toBeTruthy();
    expect(screen.getByText("Peanuts")).toBeTruthy();
    expect(screen.getByText("Wheelchair-accessible seating and a helper for the welcome desk")).toBeTruthy();
    expect(screen.getByText("Food allergies reported")).toBeTruthy();
    expect(screen.getByText("Response missing or unclear")).toBeTruthy();
    expect(screen.getByText("No accommodation needs reported")).toBeTruthy();
    expect(screen.getByText("Special assistance requested")).toBeTruthy();
    expect(screen.queryByText("No reported dietary requirements")).toBeNull();
    expect(screen.getByRole("button", { name: "View Details" })).toBeTruthy();
  });

  it("keeps the View Details / Hide toggle wired to the supplied handler", () => {
    const onToggle = vi.fn();
    const { unmount } = render(<DietCards rows={rows} expanded={null} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole("button", { name: "View Details" }));
    expect(onToggle).toHaveBeenCalledWith("diet-1");
    unmount();

    render(<DietCards rows={rows} expanded="diet-1" onToggle={onToggle} />);
    fireEvent.click(screen.getByRole("button", { name: "Hide" }));
    expect(onToggle).toHaveBeenLastCalledWith("diet-1");
  });

  it("shows a table-free empty state", () => {
    const { container } = render(<DietCards rows={[]} expanded={null} onToggle={vi.fn()} />);
    expect(container.querySelector("table")).toBeNull();
    expect(screen.getByRole("status")).toBeTruthy();
  });
});
