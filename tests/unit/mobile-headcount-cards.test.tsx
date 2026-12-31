// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HeadcountCards } from "../../components/features/headcount/headcount-client";

const row = {
  id: "hc-1",
  category: "ADULT" as const,
  date: "2026-12-24",
  session: "Revival Session",
  message: "The first message",
  dayLabel: "Day 1",
  messageNumber: "1",
  maleCount: 120,
  femaleCount: 90,
  altarCallMale: 12,
  altarCallFemale: 9,
  visitorMale: 8,
  visitorFemale: 3,
  strikingTestimony: "A powerful healing",
};

describe("HeadcountCards", () => {
  it("shows day, session/message, counts, altar figures and testimony without a table", () => {
    const { container } = render(
      <HeadcountCards rows={[row]} singular="Adult" canWrite onEdit={vi.fn()} onDelete={vi.fn()} />,
    );
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".executive-table-wrap")).toBeNull();
    expect(screen.getByText("Day 1")).toBeTruthy();
    expect(screen.getByText("The first message")).toBeTruthy();
    expect(screen.getByText("Revival Session · 1")).toBeTruthy();
    expect(screen.getByText("120")).toBeTruthy();
    expect(screen.getByText("90")).toBeTruthy();
    expect(screen.getByText("210")).toBeTruthy();
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByText("9")).toBeTruthy();
    expect(screen.getByText("21")).toBeTruthy();
    expect(screen.getByText("8")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
    expect(screen.getByText("11")).toBeTruthy();
    expect(screen.getByText("A powerful healing")).toBeTruthy();
  });

  it("wires edit and delete actions when canWrite", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<HeadcountCards rows={[row]} singular="Adult" canWrite onEdit={onEdit} onDelete={onDelete} />);
    screen.getByRole("button", { name: /edit/i }).click();
    expect(onEdit).toHaveBeenCalledWith(row);
    screen.getByRole("button", { name: /delete the first message/i }).click();
    expect(onDelete).toHaveBeenCalledWith(row);
  });

  it("hides actions for read-only viewers and reports empty state", () => {
    const { unmount } = render(
      <HeadcountCards rows={[row]} singular="Adult" canWrite={false} onEdit={vi.fn()} onDelete={vi.fn()} />,
    );
    expect(screen.queryByRole("button", { name: /edit/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /delete/i })).toBeNull();
    unmount();
    render(<HeadcountCards rows={[]} singular="Adult" canWrite onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByRole("status").textContent).toContain("No Adult Headcount entries yet");
  });
});
