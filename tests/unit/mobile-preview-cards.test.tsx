// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PreviewCards, PreviewTable } from "../../components/features/import/preview-table";
import type { RawRow } from "../../lib/import/parse";

const values = {
  timestamp: "2026-12-01 09:00",
  email: "ama@example.com",
  fullName: "Ama Serwaa Mensah",
  gender: "Female",
  ageGroup: "26-40",
  contactNumber: "0241234567",
  whatsappNumber: "0241234567",
  residentialArea: "Abeka Lapaz",
} as RawRow["values"];
const rows: RawRow[] = [{ index: 1, values }];

describe("PreviewCards", () => {
  it("shows the row number and first eight field label/value pairs without a table", () => {
    const { container } = render(<PreviewCards rows={rows} />);
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".executive-table-wrap")).toBeNull();
    expect(screen.getByText("Row 1")).toBeTruthy();
    expect(screen.getByText("fullName")).toBeTruthy();
    expect(screen.getByText("Ama Serwaa Mensah")).toBeTruthy();
    expect(screen.getByText("gender")).toBeTruthy();
    expect(screen.getByText("Female")).toBeTruthy();
    expect(screen.getAllByText("0241234567")).toHaveLength(2);
    expect(screen.getByText("Abeka Lapaz")).toBeTruthy();
    expect(screen.queryByText("localAssembly")).toBeNull();
    expect(screen.getByText(/Showing first 1 rows; all 25 fields are checked/)).toBeTruthy();
  });

  it("keeps the wide table available only at 1536px and above", () => {
    const { container } = render(<PreviewTable rows={rows} />);
    const wrap = container.querySelector(".executive-table-wrap");
    expect(wrap).toBeTruthy();
    expect(wrap?.className).toContain("hidden");
    expect(wrap?.className).toContain("2xl:block");
    expect(container.querySelector("table")).toBeTruthy();
    expect(screen.getByText("Row 1")).toBeTruthy();
  });
});
