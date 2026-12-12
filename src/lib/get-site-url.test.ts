import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The address the Admin shows for a page: the site's real host and the path,
// with no scheme and no trailing slash. The environment is read once, at
// import, so each case loads the module again.
async function siteAddressWith(
  settings: { siteUrl?: string; vercelUrl?: string },
  path: string,
): Promise<string> {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", settings.siteUrl);
  vi.stubEnv("NEXT_PUBLIC_VERCEL_URL", settings.vercelUrl);
  const { siteAddress } = await import("./get-site-url");
  return siteAddress(path);
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("siteAddress", () => {
  it("is the site's host and the path, without the scheme", async () => {
    const siteUrl = "https://www.aceyourcourse.com";
    expect(await siteAddressWith({ siteUrl }, "/exams/ce")).toBe("www.aceyourcourse.com/exams/ce");
  });

  it("is the bare host for Home", async () => {
    const siteUrl = "https://www.aceyourcourse.com";
    expect(await siteAddressWith({ siteUrl }, "/")).toBe("www.aceyourcourse.com");
  });

  it.each([
    ["a trailing slash", "https://www.aceyourcourse.com/", "www.aceyourcourse.com/faq"],
    ["several trailing slashes", "https://www.aceyourcourse.com//", "www.aceyourcourse.com/faq"],
    ["no scheme", "localhost:4000", "localhost:4000/faq"],
  ])("is clean when the site URL has %s", async (_case, siteUrl, address) => {
    expect(await siteAddressWith({ siteUrl }, "/faq")).toBe(address);
  });

  it("uses the Vercel URL when the site URL is unset", async () => {
    const vercelUrl = "ace-your-course-git-main.vercel.app";
    expect(await siteAddressWith({ vercelUrl }, "/exams/ce")).toBe(
      "ace-your-course-git-main.vercel.app/exams/ce",
    );
  });

  it("uses localhost when both are unset", async () => {
    expect(await siteAddressWith({}, "/exams/ce")).toBe("localhost:3000/exams/ce");
    expect(await siteAddressWith({}, "/")).toBe("localhost:3000");
  });
});
