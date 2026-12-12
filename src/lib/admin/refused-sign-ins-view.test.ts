import { describe, expect, it } from "vitest";

import {
  parseActivityTab,
  parseRefusedSignInParams,
  refusedReasonLabel,
  refusedSignInsHref,
} from "./refused-sign-ins-view";

// The Staff Activity screen's tabs and the Refused sign-ins list's cursor in
// the URL (UAT A-05). Anything the address gets wrong falls back: the Staff
// Activity tab, or the first page.

describe("parseActivityTab", () => {
  it("opens the Refused sign-ins tab for ?tab=refused", () => {
    expect(parseActivityTab({ tab: "refused" })).toBe("refused");
    expect(parseActivityTab({ tab: ["refused", "x"] })).toBe("refused");
  });

  it.each<Record<string, string | string[] | undefined>>([
    {},
    { tab: undefined },
    { tab: "" },
    { tab: "nonsense" },
    { tab: "REFUSED" },
    { tab: ["nonsense", "refused"] },
  ])("opens Staff Activity for %j", (params) => {
    expect(parseActivityTab(params)).toBe("activity");
  });
});

describe("parseRefusedSignInParams", () => {
  it("reads a seq as the cursor", () => {
    expect(parseRefusedSignInParams({ tab: "refused", before: "42" })).toEqual({ before: 42 });
    expect(parseRefusedSignInParams({ before: " 7 " })).toEqual({ before: 7 });
  });

  it.each(["abc", "-5", "1.5", "0", "", "1e3", "9999999999999999999", "<script>"])(
    "reads before=%j as the first page",
    (before) => {
      expect(parseRefusedSignInParams({ tab: "refused", before })).toEqual({ before: null });
    },
  );

  it("reads no cursor as the first page", () => {
    expect(parseRefusedSignInParams({ tab: "refused" })).toEqual({ before: null });
  });
});

describe("refusedSignInsHref", () => {
  it("keeps the tab, and the cursor when there is one", () => {
    expect(refusedSignInsHref({ before: null })).toBe("/admin/settings/activity?tab=refused");
    expect(refusedSignInsHref({ before: 51 })).toBe(
      "/admin/settings/activity?tab=refused&before=51",
    );
  });
});

describe("refusedReasonLabel", () => {
  it("says each reason in words", () => {
    expect(refusedReasonLabel("not-staff")).toBe("Not Staff");
    expect(refusedReasonLabel("invite-expired")).toBe("Invite expired");
  });
});
