import { describe, expect, test } from "bun:test";
import { offersPageHead, sellerFlow, sellerFunnelSearchSchema, sellerLeadAttribution } from "../src/lib/seller-flow";
import { captureSellerAttribution, readSellerAttribution } from "../src/lib/seller-funnel";

describe("shared paid seller flow", () => {
  test("offers landing and funnel navigation stay on offers", () => {
    expect(sellerFlow("/offers").detailsPath).toBe("/offers/details");
    expect(sellerFlow("/offers").basePath).toBe("/offers");
    expect(sellerFunnelSearchSchema.parse({ address: "1200 Bayshore Blvd", step: "1", gclid: "paid-click" })).toMatchObject({ address: "1200 Bayshore Blvd", step: "1", gclid: "paid-click" });
  });
  test("the default funnel still navigates within sell", () => {
    expect(sellerFlow().detailsPath).toBe("/sell/details");
    expect(sellerFlow().basePath).toBe("/sell");
  });
  test("offers uses the paid source while sell retains sell_funnel", () => {
    expect(sellerLeadAttribution("/offers", {}, "https://zombiehouses.com/offers/details").source).toBe("offers");
    expect(sellerLeadAttribution("/sell", {}, "https://zombiehouses.com/sell/details").source).toBe("sell_funnel");
  });
  test("offers first touch cannot inherit a prior sell landing or lose campaign IDs", () => {
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    captureSellerAttribution("?utm_source=organic", "https://zombiehouses.com/sell", "", storage);
    const offers = sellerFlow("/offers");
    const first = captureSellerAttribution("?utm_source=google&utm_medium=cpc&utm_campaign=paid&utm_term=house&utm_content=ad&gclid=g-1&fbclid=f-1", "https://zombiehouses.com/offers?gclid=g-1", "https://google.com", storage, offers.attributionKey);
    captureSellerAttribution("", "https://zombiehouses.com/offers/details", "", storage, offers.attributionKey);
    expect(readSellerAttribution(storage, offers.attributionKey)).toEqual(first);
    expect(first).toMatchObject({ landing_page: "https://zombiehouses.com/offers?gclid=g-1", utm_source: "google", utm_medium: "cpc", utm_campaign: "paid", utm_term: "house", utm_content: "ad", gclid: "g-1", fbclid: "f-1" });
    expect(readSellerAttribution(storage).landing_page).toBe("https://zombiehouses.com/sell");
  });
  test("offers server attribution repairs missing or wrong landing paths", () => {
    for (const landing_page of [null, "https://zombiehouses.com/sell", "not a url", "https://zombiehouses.com/offers-other"]) {
      expect(sellerLeadAttribution("/offers", { landing_page }, "https://zombiehouses.com/offers/details?gclid=g-1").landing_page).toBe("https://zombiehouses.com/offers?gclid=g-1");
    }
    expect(sellerLeadAttribution("/offers", { landing_page: "https://zombiehouses.com/offers?utm_source=google" }, "https://zombiehouses.com/offers/details").landing_page).toBe("https://zombiehouses.com/offers?utm_source=google");
    expect(sellerLeadAttribution("/sell", { landing_page: "https://zombiehouses.com/sell" }, "https://zombiehouses.com/sell/details").landing_page).toBe("https://zombiehouses.com/sell");
  });
  test.each([false, true])("offers landing/details noindex rule (details=%s)", (details) => {
    expect(offersPageHead(details).meta.find((meta) => "name" in meta && meta.name === "robots")?.content).toBe("noindex, nofollow");
  });
});
