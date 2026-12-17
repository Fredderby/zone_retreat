// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DuplicateCards } from "../../components/features/import/duplicate-review";

type Row = Parameters<typeof DuplicateCards>[0]["rows"][number];

const candidate = {
  values: {
    fullName: "Kwame Boateng",
    contactNumber: "024 555 0101",
    localAssembly: "Abeka Lapaz",
    district: "Accra",
    whatsappNumber: "024 555 0101",
  },
  normalizedName: "kwame boateng",
  normalizedPhone: "0245550101",
};

const rows: Row[] = [
  {
    id: "review-1",
    type: "SAME_CONTACT_DIFF_NAME",
    status: "PENDING",
    sourceRowIndex: 7,
    candidateJson: "{}",
    existingRegistrationId: "reg-9",
    createdAt: "2026-12-01T00:00:00.000Z",
    candidate,
    existingRegistration: {
      id: "reg-9",
      fullNameRaw: "Kofi Boateng",
      contactRaw: "024 999 2222",
      normalizedPhone: "0249992222",
      whatsappRaw: null,
      localAssemblyRaw: "Abeka Lapaz",
      districtRaw: "Accra",
      regionGroupRaw: "Greater Accra",
    },
  },
];

describe("DuplicateCards", () => {
  it("shows candidate identity, type, similarity, status and actions without a wide table", () => {
    const { container } = render(<DuplicateCards rows={rows} onDecision={vi.fn()} />);
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".executive-table-wrap")).toBeNull();
    expect(screen.getByLabelText("Possible duplicates as cards")).toBeTruthy();
    expect(screen.getByText("Kwame Boateng")).toBeTruthy();
    expect(screen.getByText("Row 7")).toBeTruthy();
    expect(screen.getByText("024 555 0101")).toBeTruthy();
    expect(screen.getByText("Abeka Lapaz")).toBeTruthy();
    expect(screen.getByText("Same contact, different name")).toBeTruthy();
    expect(screen.getByText("Shared contact number")).toBeTruthy();
    expect(screen.getByText("Kofi Boateng")).toBeTruthy();
    expect(screen.getByText("024 999 2222")).toBeTruthy();
    expect(screen.getByText("Pending")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Keep as is" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Enter a new number" })).toBeTruthy();
  });

  it("wires both decisions to the existing dialog handler", () => {
    const onDecision = vi.fn();
    render(<DuplicateCards rows={rows} onDecision={onDecision} />);
    fireEvent.click(screen.getByRole("button", { name: "Keep as is" }));
    expect(onDecision).toHaveBeenCalledWith({ id: "review-1", mode: "KEEP_AS_IS", candidate });
    fireEvent.click(screen.getByRole("button", { name: "Enter a new number" }));
    expect(onDecision).toHaveBeenLastCalledWith({ id: "review-1", mode: "NEW_NUMBER", candidate });
  });

  it("does not offer decisions once a review is resolved", () => {
    render(<DuplicateCards rows={[{ ...rows[0], status: "CORRECTED" }]} onDecision={vi.fn()} />);
    expect(screen.getByText("Corrected")).toBeTruthy();
    expect(screen.getByText("Resolved")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Keep as is" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Enter a new number" })).toBeNull();
  });
});
