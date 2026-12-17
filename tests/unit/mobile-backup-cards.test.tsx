// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BackupCards } from "../../components/features/backups/backup-list";

const completed = {
  id: "b-1",
  fileName: "retreat-db-2026-12-17.sql.gz",
  createdAt: "2026-12-17T06:15:00.000Z",
  sizeBytes: 1048576,
  status: "COMPLETED",
  createdById: "admin-1",
  administrator: "Nana Admin",
  type: "LOGICAL",
  checksumSha256: "abcdef1234567890abcdef1234567890abcdef",
};
const creating = {
  id: "b-2",
  fileName: "retreat-db-2026-12-18.sql.gz",
  createdAt: "2026-12-18T06:15:00.000Z",
  sizeBytes: 0,
  status: "CREATING",
  createdById: "admin-1",
  type: "LOGICAL",
};

describe("BackupCards", () => {
  it("shows backup details without a horizontally scrollable table", () => {
    const { container } = render(<BackupCards backups={[completed, creating]} onRestore={vi.fn()} />);
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".executive-table-wrap")).toBeNull();
    expect(screen.getByText("retreat-db-2026-12-17.sql.gz")).toBeTruthy();
    expect(screen.getByText("1.0 MB")).toBeTruthy();
    expect(screen.getByText("Completed")).toBeTruthy();
    expect(screen.getByText("Creating")).toBeTruthy();
    expect(screen.getByText("Nana Admin")).toBeTruthy();
    expect(screen.getByText("abcdef123456…abcdef")).toBeTruthy();
    expect(screen.getByText("Checksum recorded")).toBeTruthy();
    expect(screen.getByText("Pending verification")).toBeTruthy();
  });

  it("keeps download, restore and non-completed states", () => {
    const onRestore = vi.fn();
    render(<BackupCards backups={[completed, creating]} onRestore={onRestore} />);
    expect(screen.getByRole("link", { name: /download/i }).getAttribute("href")).toBe("/api/backups/b-1/download");
    fireEvent.click(screen.getByRole("button", { name: /restore/i }));
    expect(onRestore).toHaveBeenCalledWith(completed);
    expect(screen.getAllByRole("button", { name: /restore/i })).toHaveLength(1);
    expect(screen.getAllByRole("link", { name: /download/i })).toHaveLength(1);
  });

  it("disables restore while busy and renders loading, error and empty states", () => {
    const { unmount } = render(<BackupCards backups={[completed]} busy onRestore={vi.fn()} />);
    expect((screen.getByRole("button", { name: /restore/i }) as HTMLButtonElement).disabled).toBe(true);
    unmount();

    const loading = render(<BackupCards backups={[]} loading onRestore={vi.fn()} />);
    expect(screen.getByRole("status").textContent).toContain("Loading backups");
    loading.unmount();

    const error = render(<BackupCards backups={[]} error onRestore={vi.fn()} />);
    expect(screen.getByText("Backups could not be loaded.")).toBeTruthy();
    error.unmount();

    const { container } = render(<BackupCards backups={[]} onRestore={vi.fn()} />);
    expect(container.querySelector("table")).toBeNull();
    expect(screen.getByText("No backups yet. Create your first backup.")).toBeTruthy();
  });
});
