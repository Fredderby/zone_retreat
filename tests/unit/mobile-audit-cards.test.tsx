// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuditCards, type AuditRow } from "../../components/features/audit/audit-table";

const row: AuditRow = {
  id: "audit-1",
  user: "Nana Adjovi",
  action: "EVENT_REGISTRATION_CREATED",
  entityType: "Registration",
  entityId: "reg-77",
  createdAt: "2026-12-02T10:30:00.000Z",
  details: { registrationCode: "DR26-0077", attendeeOnSite: true },
  ip: "127.0.0.1",
};

describe("AuditCards", () => {
  it("shows the action, entity, user, timestamp and readable summary without a table", () => {
    const onViewDetails = vi.fn();
    const { container } = render(<AuditCards rows={[row]} onViewDetails={onViewDetails} />);

    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".executive-table-wrap")).toBeNull();
    expect(screen.getByLabelText("Audit events as cards")).toBeTruthy();
    expect(screen.getByText("Registration created")).toBeTruthy();
    expect(screen.getAllByText("Registration").length).toBeGreaterThan(0);
    expect(screen.getByText("Nana Adjovi")).toBeTruthy();
    expect(screen.getByText(/reg-77/)).toBeTruthy();
    expect(screen.getAllByText(/2026/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Member registered/)).toBeTruthy();
    expect(screen.getAllByText(/DR26-0077/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /view details/i }));
    expect(onViewDetails).toHaveBeenCalledTimes(1);
    expect(onViewDetails).toHaveBeenCalledWith(row);
  });

  it("renders a state message instead of empty rows", () => {
    render(<AuditCards rows={[]} onViewDetails={vi.fn()} />);
    expect(screen.getByRole("status").textContent).toBe("No audit events match.");
  });
});
