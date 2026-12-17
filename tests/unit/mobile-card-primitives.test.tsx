// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MobileBadge, MobileCard, MobileCardList, MobileCardState } from "../../components/features/common/mobile-cards";

describe("mobile card primitives", () => {
  it("renders an accessible, table-free card list with details and actions", () => {
    const { container } = render(
      <MobileCardList label="Review items">
        <MobileCard
          title="Ama Serwaa Mensah"
          subtitle="DR26-0001"
          initials="AM"
          badge={<MobileBadge tone="emerald">Verified</MobileBadge>}
          fields={[{ label: "Contact", value: "0241234567", breakAll: true }, { label: "Group", value: "Abeka Lapaz" }]}
          href="/registrations/1"
        />
      </MobileCardList>,
    );
    expect(container.querySelector("table")).toBeNull();
    expect(screen.getByLabelText("Review items")).toBeTruthy();
    expect(screen.getByText("Ama Serwaa Mensah")).toBeTruthy();
    expect(screen.getByText("DR26-0001")).toBeTruthy();
    expect(screen.getByText("0241234567")).toBeTruthy();
    expect(screen.getByText("Abeka Lapaz")).toBeTruthy();
    expect(screen.getByText("Verified")).toBeTruthy();
    expect(screen.getByRole("link", { name: /view full details/i }).getAttribute("href")).toBe("/registrations/1");
  });

  it("renders custom actions and state messages", () => {
    render(
      <MobileCardList label="Actions">
        <MobileCard title="Row" initials="R" fields={[]} actions={<button type="button">Verify</button>} />
        <MobileCardState state="empty" message="Nothing here" />
      </MobileCardList>,
    );
    expect(screen.getByRole("button", { name: "Verify" })).toBeTruthy();
    expect(screen.getByText("Nothing here")).toBeTruthy();
  });
});
