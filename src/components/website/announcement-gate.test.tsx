import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AnnouncementBar } from "./announcement-bar";
import { AnnouncementGate } from "./announcement-gate";

// A dismissed bar must never show on a reload (UAT W-09). The server can't see
// storage, so it always sends the bar; the gate's inline script, which runs as
// the page loads and before React does, hides it. These tests take the
// server's HTML and run that script over it, as a browser would.

const STORAGE_KEY = "ayc.announcement.dismissed";
const MESSAGES = [{ text: "Physical copies on Shopee", href: "/products" }];

/** Loads the server's HTML for the announcement `id` and runs its inline script. */
function loadPage(id: string) {
  document.body.innerHTML = renderToString(
    <>
      <AnnouncementGate id={id} nonce="test-nonce" />
      <AnnouncementBar id={id} messages={MESSAGES} />
    </>,
  );
  const script = document.querySelector("script");
  // Setting innerHTML doesn't run a script, as loading the page does.
  new Function(script?.textContent ?? "")();
  return { script, bar: document.querySelector("a") };
}

describe("AnnouncementGate", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.head.innerHTML = "";
    document.body.innerHTML = "";
  });

  it("hides a dismissed announcement before React runs", () => {
    window.localStorage.setItem(STORAGE_KEY, "2026-10-launch+member-app");
    expect(loadPage("2026-10-launch+member-app").bar).not.toBeVisible();
  });

  it("shows an announcement that was never dismissed", () => {
    expect(loadPage("a1").bar).toBeVisible();
  });

  it("shows a new announcement though an older one was dismissed", () => {
    window.localStorage.setItem(STORAGE_KEY, "a0");
    expect(loadPage("a1").bar).toBeVisible();
  });

  it("shows the bar, with no error, when storage is blocked", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("The operation is insecure.", "SecurityError");
    });
    expect(loadPage("a1").bar).toBeVisible();
    expect(logged).not.toHaveBeenCalled();
  });

  it("carries the request's nonce, so the strict CSP lets it run", () => {
    expect(loadPage("a1").script).toHaveAttribute("nonce", "test-nonce");
  });

  it("can't be broken out of by the announcement's id", () => {
    const id = `"]{}</script><img src=x>`;
    window.localStorage.setItem(STORAGE_KEY, id);
    const { bar } = loadPage(id);
    expect(document.querySelector("img")).toBeNull();
    expect(bar).not.toBeVisible();
  });
});
