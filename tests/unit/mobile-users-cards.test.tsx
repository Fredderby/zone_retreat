// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UserCards } from "../../components/features/users/users-client";

const user = {
  id: "u-1",
  name: "Ama Serwaa Mensah",
  email: "ama.serwaa.mensah@example.com",
  role: "REGISTRATION_OFFICER",
  active: true,
  lastLoginAt: "2026-12-01T08:30:00.000Z",
  createdAt: "2026-11-01T08:30:00.000Z",
};

function setup(overrides: Partial<typeof user> = {}, busy = false) {
  const onIssueToken = vi.fn();
  const onRoleChange = vi.fn();
  const onDeactivate = vi.fn();
  const view = render(
    <UserCards
      users={[{ ...user, ...overrides }]}
      busy={busy}
      onIssueToken={onIssueToken}
      onRoleChange={onRoleChange}
      onDeactivate={onDeactivate}
    />,
  );
  return { ...view, onIssueToken, onRoleChange, onDeactivate };
}

describe("UserCards", () => {
  it("shows account details without a horizontally scrollable table", () => {
    const { container } = setup();
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".executive-table-wrap")).toBeNull();
    expect(screen.getByText("Ama Serwaa Mensah")).toBeTruthy();
    expect(screen.getByText("ama.serwaa.mensah@example.com")).toBeTruthy();
    expect(screen.getAllByText("REGISTRATION_OFFICER").length).toBeGreaterThan(0);
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText("Create and manage registrations and check-in")).toBeTruthy();
    expect(screen.getByText("Last login")).toBeTruthy();
  });

  it("keeps the reset, deactivate and role handlers", () => {
    const { onIssueToken, onRoleChange, onDeactivate } = setup();
    fireEvent.click(screen.getByRole("button", { name: /issue reset token/i }));
    expect(onIssueToken).toHaveBeenCalledWith("u-1");
    fireEvent.click(screen.getByRole("button", { name: /deactivate/i }));
    expect(onDeactivate).toHaveBeenCalledWith("u-1");
    fireEvent.change(screen.getByLabelText(/role for/i), { target: { value: "ADMIN" } });
    expect(onRoleChange).toHaveBeenCalledWith("u-1", "ADMIN");
  });

  it("honours busy and inactive disabled states", () => {
    setup({}, true);
    expect((screen.getByRole("button", { name: /issue reset token/i }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: /deactivate/i }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText(/role for/i) as HTMLSelectElement).disabled).toBe(true);
  });

  it("disables deactivation for inactive accounts and renders an empty state", () => {
    setup({ active: false });
    expect((screen.getByRole("button", { name: /deactivate/i }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Inactive")).toBeTruthy();

    const { container } = render(
      <UserCards users={[]} busy={false} onIssueToken={vi.fn()} onRoleChange={vi.fn()} onDeactivate={vi.fn()} />,
    );
    expect(container.querySelector("table")).toBeNull();
    expect(screen.getByText("No user accounts yet.")).toBeTruthy();
  });
});
