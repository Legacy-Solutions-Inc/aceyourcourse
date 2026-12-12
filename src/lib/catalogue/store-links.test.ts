import { describe, expect, it } from "vitest";

import {
  testComingSoonProduct,
  testComingSoonProductKeepingSale,
  testLiveProduct,
} from "../../../test/fixtures/catalogue";
import {
  followLink,
  isMarketplaceUrl,
  isOnHost,
  resolveStoreLink,
  storeLinksFor,
} from "./store-links";

const SHOP_LINKS = {
  shopee: "https://shopee.ph/aceyourcourse",
  lazada: "https://www.lazada.com.ph/shop/aceyourcourse",
  tiktok: null,
};

const LISTING = "https://shopee.ph/CE-Formula-Flash-Cards-i.1276620555.24292303887";

describe("resolveStoreLink", () => {
  it("uses the Product's own Listing first", () => {
    const product = testLiveProduct({ listings: { shopee: LISTING } });
    expect(resolveStoreLink(product, "shopee", SHOP_LINKS)).toEqual({
      href: LISTING,
      link: "listing",
    });
  });

  it("falls back to the Marketplace's shop page when the Product has no Listing there", () => {
    const product = testLiveProduct({ listings: { shopee: LISTING } });
    expect(resolveStoreLink(product, "lazada", SHOP_LINKS)).toEqual({
      href: "https://www.lazada.com.ph/shop/aceyourcourse",
      link: "shop",
    });
  });

  it("is null, hiding the button, with neither a Listing nor a shop page", () => {
    const product = testLiveProduct({ listings: {} });
    expect(resolveStoreLink(product, "tiktok", SHOP_LINKS)).toBeNull();
  });

  it("links to the shop page when there is no Product", () => {
    expect(resolveStoreLink(null, "shopee", SHOP_LINKS)).toEqual({
      href: "https://shopee.ph/aceyourcourse",
      link: "shop",
    });
    expect(resolveStoreLink(null, "tiktok", SHOP_LINKS)).toBeNull();
  });

  it.each(["shopee", "lazada", "tiktok"] as const)(
    "never gives a Coming Soon Product a %s buy link, even with a shop page",
    (marketplace) => {
      expect(resolveStoreLink(testComingSoonProduct(), marketplace, SHOP_LINKS)).toBeNull();
    },
  );
});

describe("storeLinksFor", () => {
  it("lists a store link per Marketplace that has somewhere to go, in display order", () => {
    expect(storeLinksFor(testLiveProduct({ listings: { shopee: LISTING } }), SHOP_LINKS)).toEqual([
      { marketplace: "shopee", storeLink: { href: LISTING, link: "listing" } },
      {
        marketplace: "lazada",
        storeLink: { href: "https://www.lazada.com.ph/shop/aceyourcourse", link: "shop" },
      },
    ]);
  });

  it("is empty for a Coming Soon Product, or with nowhere to go", () => {
    expect(storeLinksFor(testComingSoonProduct(), SHOP_LINKS)).toEqual([]);
    // Even one that keeps its Listing for when it goes Live (UAT A-19).
    expect(storeLinksFor(testComingSoonProductKeepingSale(), SHOP_LINKS)).toEqual([]);
    expect(
      storeLinksFor(testLiveProduct({ listings: {} }), {
        shopee: null,
        lazada: null,
        tiktok: null,
      }),
    ).toEqual([]);
  });
});

describe("followLink", () => {
  it("is the Shopee shop page", () => {
    expect(followLink(SHOP_LINKS)).toEqual({
      href: "https://shopee.ph/aceyourcourse",
      link: "shop",
    });
  });

  it("is null when there is no Shopee shop page", () => {
    expect(followLink({ ...SHOP_LINKS, shopee: null })).toBeNull();
  });
});

describe("storeLinksFor with no Product", () => {
  it("gives the shop pages of the Marketplaces that have one, in display order", () => {
    expect(storeLinksFor(null, SHOP_LINKS)).toEqual([
      { marketplace: "shopee", storeLink: { href: SHOP_LINKS.shopee, link: "shop" } },
      { marketplace: "lazada", storeLink: { href: SHOP_LINKS.lazada, link: "shop" } },
    ]);
  });
});

describe("isMarketplaceUrl", () => {
  it("accepts the Marketplace's host and its subdomains", () => {
    expect(isMarketplaceUrl("https://shopee.ph/aceyourcourse", "shopee")).toBe(true);
    expect(isMarketplaceUrl("https://www.lazada.com.ph/shop/aceyourcourse", "lazada")).toBe(true);
    expect(isMarketplaceUrl("https://vt.tiktok.com/ZS49ve6cu/", "tiktok")).toBe(true);
  });

  it("rejects another Marketplace, a look-alike host and a non-URL", () => {
    expect(isMarketplaceUrl("https://shopee.ph/aceyourcourse", "lazada")).toBe(false);
    expect(isMarketplaceUrl("https://shopee.ph.example.com/sale", "shopee")).toBe(false);
    expect(isMarketplaceUrl("https://notshopee.ph/sale", "shopee")).toBe(false);
    expect(isMarketplaceUrl("shopee.ph/aceyourcourse", "shopee")).toBe(false);
  });
});

describe("isOnHost", () => {
  it("accepts a link on one of the hosts or a subdomain of one", () => {
    expect(isOnHost("https://www.facebook.com/aceyourcourseph", ["facebook.com"])).toBe(true);
    expect(isOnHost("https://m.facebook.com/aceyourcourseph", ["facebook.com"])).toBe(true);
    expect(isOnHost("https://instagram.com/x", ["facebook.com", "instagram.com"])).toBe(true);
  });

  it("rejects another host, a look-alike host and a non-URL", () => {
    expect(isOnHost("https://www.instagram.com/x", ["facebook.com"])).toBe(false);
    expect(isOnHost("https://facebook.com.example.com/x", ["facebook.com"])).toBe(false);
    expect(isOnHost("https://notfacebook.com/x", ["facebook.com"])).toBe(false);
    expect(isOnHost("facebook.com/x", ["facebook.com"])).toBe(false);
  });
});
