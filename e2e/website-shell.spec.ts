import { expect, type Locator, test } from "@playwright/test";

// The Website shell on a real browser. The e2e server runs with the Member App
// switch off (MEMBER_APP_LIVE unset), the launch default.

const CREAM = "rgb(246, 241, 231)";

const EXAMS = [
  ["Civil Engineering", "/exams/ce"],
  ["Mechanical Engineering", "/exams/me"],
  ["Electrical Engineering", "/exams/ee"],
  ["Medical Technology", "/exams/mt"],
  ["Accountancy", "/exams/cpa"],
] as const;

test("sets a nonce Content-Security-Policy on a public page", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.headers()["content-security-policy"]).toMatch(
    /script-src 'self' 'nonce-[^']+' 'strict-dynamic'/,
  );
});

test("shows no Member App link while the switch is off", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('a[href^="/app"]')).toHaveCount(0);
});

test.describe("in dark mode", () => {
  test.use({ colorScheme: "dark" });

  test("keeps the light theme", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("body")).toHaveCSS("background-color", CREAM);
  });
});

test.describe("on desktop", () => {
  test("opens the Exams menu, lists every Exam, and closes on Escape", async ({ page }) => {
    await page.goto("/");
    const examsButton = page.getByRole("button", { name: "Exams" });

    await examsButton.click();
    await expect(examsButton).toHaveAttribute("aria-expanded", "true");
    const header = page.getByRole("banner");
    for (const [name, href] of EXAMS) {
      const tile = header.getByRole("link", { name: new RegExp(name) });
      await expect(tile).toBeVisible();
      await expect(tile).toHaveAttribute("href", href);
    }

    await page.keyboard.press("Escape");
    await expect(examsButton).toHaveAttribute("aria-expanded", "false");
    await expect(header.getByRole("link", { name: /Civil Engineering/ })).toBeHidden();
  });

  test("remembers a dismissed announcement on the next visit", async ({ page }) => {
    await page.goto("/");
    const dismiss = page.getByRole("button", { name: "Dismiss announcement" });

    await dismiss.click();
    await expect(dismiss).toBeHidden();

    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "Dismiss announcement" })).toBeHidden();
  });

  test("never shows a dismissed announcement on a reload, not even for a frame", async ({
    page,
  }) => {
    // Checked as the bar is added to the page and on every frame, from before
    // the page's own scripts run.
    await page.addInitScript(() => {
      const seen = { added: 0, shown: 0 };
      Object.assign(window, { announcementSeen: seen });
      const check = () => {
        const bar = document.querySelector("[data-announcement-id]");
        if (!bar) return;
        seen.added += 1;
        if (bar.getClientRects().length > 0) seen.shown += 1;
      };
      new MutationObserver(check).observe(document, { childList: true, subtree: true });
      const everyFrame = () => {
        check();
        requestAnimationFrame(everyFrame);
      };
      requestAnimationFrame(everyFrame);
    });
    const seen = () =>
      page.evaluate(
        () =>
          (window as unknown as { announcementSeen: { added: number; shown: number } })
            .announcementSeen,
      );
    const bar = page.locator("[data-announcement-id]");

    await page.goto("/");
    expect((await seen()).shown).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Dismiss announcement" }).click();
    await expect(bar).toHaveCount(0);

    await page.reload();
    // React has taken the bar out, so nothing can show it any more.
    await expect(bar).toHaveCount(0);
    const { added, shown } = await seen();
    // The server sent the bar, and it was hidden all along.
    expect(added).toBeGreaterThan(0);
    expect(shown).toBe(0);
  });

  for (const width of [760, 820, 900, 960, 1023, 1024, 1280]) {
    test(`keeps the header's Member App links on one line at ${width} px`, async ({ page }) => {
      test.skip(
        process.env.MEMBER_APP_LIVE !== "true",
        "The links need the Member App switch on: run with MEMBER_APP_LIVE=true",
      );
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const header = page.getByRole("banner");
      // A 44 px button holds one line; its text's own height tells two apart.
      const lines = (link: Locator) =>
        link.evaluate((element) => {
          const text = document.createRange();
          text.selectNodeContents(element);
          const style = getComputedStyle(element);
          const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5;
          return Math.round(text.getBoundingClientRect().height / lineHeight);
        });
      const signIn = header.getByRole("link", { name: "Sign in" });
      await expect(signIn).toHaveCount(1);
      expect(await lines(signIn)).toBe(1);
      for (const link of await header.getByRole("link").all()) {
        if (await link.isVisible()) {
          const box = await link.boundingBox();
          expect(box && box.x >= 0 && box.x + box.width <= width).toBe(true);
        }
      }
      expect(
        await page.evaluate(() => {
          const row = document.querySelector("header > div:last-child");
          return row ? row.scrollWidth - row.clientWidth : null;
        }),
      ).toBe(0);
      const siteLinks = header.getByRole("navigation", { name: "Main" }).getByRole("link");
      for (const link of await siteLinks.all()) expect(await lines(link)).toBe(1);
    });
  }
});

test.describe("on a 390 px phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens a drawer with the Exam grid, the four links and the Printed copies row", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Exams" })).toBeHidden();

    await page.getByRole("button", { name: "Open menu" }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();

    for (const [name, href] of EXAMS) {
      const tile = drawer.getByRole("link", { name: new RegExp(name) });
      await expect(tile).toBeVisible();
      await expect(tile).toHaveAttribute("href", href);
    }
    for (const name of ["Products", "Reviews", "About", "FAQ"]) {
      await expect(drawer.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(drawer.getByText("Printed copies")).toBeVisible();
    for (const [name, href] of [
      [/shopee/i, "https://shopee.ph/aceyourcourse"],
      [/lazada/i, "https://www.lazada.com.ph/shop/aceyourcourse"],
      [/tiktok/i, "https://vt.tiktok.com/ZS49ve6cu/?page=TikTokShop"],
    ] as const) {
      const link = drawer.getByRole("link", { name });
      await expect(link).toHaveAttribute("href", href);
      await expect(link).toHaveAttribute("target", "_blank");
    }

    await page.getByRole("button", { name: "Close menu" }).click();
    await expect(drawer).toBeHidden();
  });
});
