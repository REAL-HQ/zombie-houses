import { describe, it, expect } from "bun:test";
import { computeLeadScore, matchesFocus, stageAggregate, manualLeadSchema } from "../src/lib/crm";
import type { SellerLead } from "../src/lib/seller-lead-admin";
const now = new Date("2026-12-04T17:00:00Z");
const base = {
  id: "a",
  stage: "new",
  created_at: "2026-11-20T00:00:00Z",
  stage_changed_at: "2026-11-20T00:00:00Z",
  last_contacted_at: null,
  next_follow_up_at: null,
  arv: null,
  offer_amount: null,
  asking_price: null,
} as SellerLead;
describe("Lead Score", () => {
  it("missing answers are neutral", () =>
    expect(computeLeadScore({})).toEqual({ score: 50, band: "warm", reasons: [] }));
  it("ranks timeline urgency", () => {
    const scores = ["asap", "1_month", "3_months", "6_months"].map(
      (timeline) => computeLeadScore({ timeline }).score,
    );
    expect(scores).toEqual([70, 60, 50, 40]);
  });
  it("scores Poor, the actual funnel answer", () =>
    expect(computeLeadScore({ condition: "Poor" }).score).toBe(65));
  it("scores major repair condition", () =>
    expect(computeLeadScore({ condition: "major_repairs" }).score).toBe(65));
  it("scores foreclosure motivation", () =>
    expect(computeLeadScore({ sell_reason: "foreclosure" }).score).toBe(65));
  it("scores owner and no agent", () =>
    expect(computeLeadScore({ is_owner: true, has_agent: false }).score).toBe(60));
  it("scores vacant occupancy", () =>
    expect(computeLeadScore({ occupancy: "vacant" }).score).toBe(60));
  it("caps at 100 and bands hot", () =>
    expect(
      computeLeadScore({
        timeline: "asap",
        condition: "teardown",
        sell_reason: "inherited",
        is_owner: true,
        has_agent: false,
        occupancy: "vacant",
      }).score,
    ).toBe(100));
});
describe("Today Focus", () => {
  it("new uncontacted only", () => {
    expect(matchesFocus(base, "new", [], [], now)).toBe(true);
    expect(
      matchesFocus({ ...base, last_contacted_at: now.toISOString() }, "new", [], [], now),
    ).toBe(false);
  });
  it("followup includes entire ET day", () => {
    expect(
      matchesFocus({ ...base, next_follow_up_at: "2026-12-05T04:59:00Z" }, "due", [], [], now),
    ).toBe(true);
    expect(
      matchesFocus({ ...base, next_follow_up_at: "2026-12-05T05:01:00Z" }, "due", [], [], now),
    ).toBe(false);
  });
  it("open task due included", () =>
    expect(
      matchesFocus(
        base,
        "due",
        [{ lead_id: "a", due_at: "2026-12-03T12:00:00Z", completed_at: null }],
        [],
        now,
      ),
    ).toBe(true));
  it("offers need three days", () =>
    expect(
      matchesFocus(
        { ...base, stage: "offer_made", stage_changed_at: "2026-12-01T17:00:00Z" },
        "offers",
        [],
        [],
        now,
      ),
    ).toBe(true));
  it("negotiating needs eight days", () =>
    expect(
      matchesFocus(
        { ...base, stage: "negotiating", stage_changed_at: "2026-11-26T17:00:00Z" },
        "negotiating",
        [],
        [],
        now,
      ),
    ).toBe(true));
  it("recent activity prevents stale flag", () =>
    expect(
      matchesFocus(base, "stale", [], [{ lead_id: "a", created_at: now.toISOString() }], now),
    ).toBe(false));
  it("purchased not stale", () =>
    expect(matchesFocus({ ...base, stage: "closed" }, "stale", [], [], now)).toBe(false));
});
describe("Stage Aggregates", () => {
  it("missing numbers stay absent", () =>
    expect(stageAggregate([base], ["new"])).toEqual({ count: 1, value: null, profit: null }));
  it("uses actual offer or asking and profit pairs", () =>
    expect(
      stageAggregate(
        [{ ...base, arv: 300000, offer_amount: 180000, asking_price: 200000 }],
        ["new"],
      ),
    ).toEqual({ count: 1, value: 180000, profit: 120000 }));
});
describe("Manual Leads", () => {
  it("requires address and name and contact", () => {
    expect(
      manualLeadSchema.safeParse({ address: "1200 Test Street", first_name: "TEST" }).success,
    ).toBe(false);
    expect(
      manualLeadSchema.safeParse({
        address: "1200 Test Street",
        first_name: "TEST",
        email: "test@example.com",
      }).success,
    ).toBe(true);
  });
  it("validates phone", () =>
    expect(
      manualLeadSchema.safeParse({ address: "1200 Test Street", first_name: "TEST", phone: "123" })
        .success,
    ).toBe(false));
});
