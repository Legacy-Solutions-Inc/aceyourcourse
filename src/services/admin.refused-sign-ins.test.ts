import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeniedReason, RefusedSignInList } from "@/services/admin.types";

import { ADMIN_ARMS } from "../../test/admin-arms";
import { sampleActor } from "../../test/admin-inputs";

// The Refused sign-ins list for Owners (UAT A-05; spec story 53): every
// refused Admin sign-in the Staff Guard recorded, newest first, 50 to a page,
// paged by a cursor (the last record's seq) so refusals recorded while an
// Owner pages are never repeated or skipped. Read-only, and an Editor is
// refused all of it, since the emails are personal data. Run against every
// arm.

const BOOT = new Date("2026-12-09T02:00:00.000Z");
const MINUTE = 60_000;

const OWNER = sampleActor("owner");
const EDITOR = sampleActor("editor");

describe.each(ADMIN_ARMS)("Admin seam: Refused sign-ins list ($name)", (arm) => {
  const { seam } = arm;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(BOOT);
    await arm.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Records a refusal as the Staff Guard does, `minutes` after boot. */
  const refuse = (email: string, reason: DeniedReason, minutes: number) =>
    seam.recordDeniedSignIn({ email, reason, at: new Date(BOOT.getTime() + minutes * MINUTE) });

  /** The list as an Owner reads it, which must not be refused. */
  async function list(before: number | null = null): Promise<RefusedSignInList> {
    const listed = await seam.listRefusedSignIns(OWNER, { before });
    if (!listed.ok) throw new Error(`Refused: ${listed.error.kind}`);
    return listed.value;
  }

  const emailsOf = ({ entries }: RefusedSignInList) => entries.map(({ email }) => email);

  it("is empty before anything is recorded", async () => {
    expect(await list()).toEqual({ entries: [], olderBefore: null });
  });

  it("lists each refusal newest first, with its email, reason and time", async () => {
    const juan = await refuse("juan.delacruz@gmail.com", "not-staff", 1);
    const expired = await refuse("expired.invite@example.com", "invite-expired", 5);
    const kim = await refuse("kim.reyes@gmail.com", "not-staff", 9);

    expect(await list()).toEqual({ entries: [kim, expired, juan], olderBefore: null });
    expect((await list()).entries[1]).toEqual({
      id: expect.any(String),
      email: "expired.invite@example.com",
      reason: "invite-expired",
      at: new Date(BOOT.getTime() + 5 * MINUTE).toISOString(),
    });
  });

  it("pages 50 at a time by the cursor, never repeating or skipping one recorded meanwhile", async () => {
    for (let n = 1; n <= 51; n += 1) await refuse(`user${n}@example.com`, "not-staff", n);

    const first = await list();
    expect(first.entries).toHaveLength(50);
    expect(first.entries[0]?.email).toBe("user51@example.com");
    expect(first.entries.at(-1)?.email).toBe("user2@example.com");
    expect(first.olderBefore).not.toBeNull();

    // A refusal recorded between the two reads goes to the next first page.
    await refuse("late@example.com", "not-staff", 60);

    const second = await list(first.olderBefore);
    expect(emailsOf(second)).toEqual(["user1@example.com"]);
    expect(second.olderBefore).toBeNull();
    expect(emailsOf(await list())[0]).toBe("late@example.com");
  });

  it("refuses an Editor, giving none of it", async () => {
    await refuse("juan.delacruz@gmail.com", "not-staff", 1);
    expect(await seam.listRefusedSignIns(EDITOR, { before: null })).toEqual({
      ok: false,
      error: { kind: "forbidden", message: "ONLY AN OWNER CAN SEE REFUSED SIGN-INS" },
    });
  });

  it("records nothing by being read", async () => {
    await refuse("juan.delacruz@gmail.com", "not-staff", 1);
    const before = await arm.staffActivity();
    await list();
    await seam.listRefusedSignIns(EDITOR, { before: null });
    expect(await arm.staffActivity()).toEqual(before);
    expect(await arm.deniedSignIns()).toHaveLength(1);
  });
});
