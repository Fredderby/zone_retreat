// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VerificationCards, type VerificationRow } from "../../components/features/verification/verification-table";

const row: VerificationRow = {
  id: "reg-1",
  registrationCode: "DR26-0001",
  fullNameRaw: "Ama Serwaa Mensah",
  gender: "FEMALE",
  contactRaw: "0241234567",
  localAssemblyRaw: "Abeka",
  districtRaw: "Accra",
  regionGroupRaw: "Abeka Lapaz",
  verificationStatus: "UNVERIFIED",
  verifiedAt: null,
  verifiedBy: null,
  verifiedById: null,
  createdAt: "2026-12-01T08:00:00.000Z",
};

describe("VerificationCards", () => {
  it("shows the row details and Verify action without a wide table", () => {
    const onConfirm = vi.fn();
    const { container } = render(<VerificationCards rows={[row]} onConfirm={onConfirm} onReverse={vi.fn()} />);

    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".executive-table-wrap")).toBeNull();
    expect(screen.getByLabelText("Verification records as cards")).toBeTruthy();
    expect(screen.getByText("Ama Serwaa Mensah")).toBeTruthy();
    expect(screen.getByText("DR26-0001")).toBeTruthy();
    expect(screen.getByText("Female")).toBeTruthy();
    expect(screen.getByText("0241234567")).toBeTruthy();
    expect(screen.getByText("Abeka Lapaz")).toBeTruthy();
    expect(screen.getByText("Pending")).toBeTruthy();
    expect(screen.getByText("Verified at")).toBeTruthy();
    expect(screen.getByText("Verifier")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Verify" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith(row);
  });

  it("preserves Reverse, the non-reversible verified state and the lock", () => {
    const onReverse = vi.fn();
    const verified = { ...row, verificationStatus: "VERIFIED" as const, verifiedAt: "2026-12-02T10:00:00.000Z", verifiedBy: "Officer Kwame" };
    const { unmount } = render(<VerificationCards rows={[verified]} canReverse onConfirm={vi.fn()} onReverse={onReverse} />);

    expect(screen.getByText("Verified")).toBeTruthy();
    expect(screen.getByText("Officer Kwame")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reverse" }));
    expect(onReverse).toHaveBeenCalledWith(verified);
    unmount();

    render(<VerificationCards rows={[verified]} onConfirm={vi.fn()} onReverse={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Reverse" })).toBeNull();
    unmount();

    render(<VerificationCards rows={[row]} verificationLocked onConfirm={vi.fn()} onReverse={vi.fn()} />);
    const locked = screen.getByRole("button", { name: "Locked" });
    expect(locked.hasAttribute("disabled")).toBe(true);
    expect(locked.getAttribute("title")).toBe("Verification is locked by the Super Admin");
    expect(screen.queryByRole("button", { name: "Verify" })).toBeNull();
  });

  it("renders a state message instead of empty rows", () => {
    render(<VerificationCards rows={[]} onConfirm={vi.fn()} onReverse={vi.fn()} />);
    expect(screen.getByRole("status").textContent).toBe("No matching participants.");
  });
});
