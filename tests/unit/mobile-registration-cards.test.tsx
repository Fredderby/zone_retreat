// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MobileRegistrationCards } from "../../components/features/registrations/mobile-registration-cards";

type Row = { [key: string]: string | number | boolean | null };
const rows: Row[] = [{
  id: "reg-1", registrationCode: "R-2026-001", fullNameRaw: "Ama Serwaa Mensah", gender: "FEMALE", ageGroup: "26-40 years",
  contactRaw: "024 123 4567", regionGroupRaw: "Abeka Lapaz", departmentUnit: "Choir", churchStatusRaw: "Church Worker", verificationStatus: "VERIFIED",
}];

describe("MobileRegistrationCards", () => {
  it("shows a member's details without a horizontally scrollable table", () => {
    const { container } = render(<MobileRegistrationCards rows={rows} sort="fullName" order="asc" onSort={vi.fn()} onToggleOrder={vi.fn()} />);
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".executive-table-wrap")).toBeNull();
    expect(screen.getByText("Ama Serwaa Mensah")).toBeTruthy();
    expect(screen.getByText("R-2026-001")).toBeTruthy();
    expect(screen.getByText("024 123 4567")).toBeTruthy();
    expect(screen.getByText("Abeka Lapaz")).toBeTruthy();
    expect(screen.getByText("Choir")).toBeTruthy();
    expect(screen.getAllByText("Church Worker")).toHaveLength(1);
    expect(screen.getByText("Verified")).toBeTruthy();
    expect(screen.getByRole("link", { name: /view full details/i }).getAttribute("href")).toBe("/registrations/reg-1");
  });

  it("shows a delete action only when deletion is enabled", () => {
    const onDelete = vi.fn();
    const view = render(<MobileRegistrationCards rows={rows} sort="fullName" order="asc" onSort={vi.fn()} onToggleOrder={vi.fn()} canDelete onDelete={onDelete} />);
    fireEvent.click(screen.getByRole("button", { name: /delete ama serwaa mensah/i }));
    expect(onDelete).toHaveBeenCalledWith(rows[0]);
    view.rerender(<MobileRegistrationCards rows={rows} sort="fullName" order="asc" onSort={vi.fn()} onToggleOrder={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /delete ama serwaa mensah/i })).toBeNull();
  });

  it("marks pending members and exposes sort controls", () => {
    render(<MobileRegistrationCards rows={[{ ...rows[0], verificationStatus: "UNVERIFIED", id: "reg-2" }]} sort="gender" order="desc" onSort={vi.fn()} onToggleOrder={vi.fn()} />);
    expect(screen.getByText("Pending")).toBeTruthy();
    expect((screen.getByLabelText("Sort members by") as HTMLSelectElement).value).toBe("gender");
    expect(screen.getByRole("button", { name: /sort ascending/i })).toBeTruthy();
  });
});
