// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import refused from "../../../test/fixtures/vdocipher/error.json";
import otp from "../../../test/fixtures/vdocipher/otp.json";
import credentials from "../../../test/fixtures/vdocipher/upload-credentials.json";
import preUpload from "../../../test/fixtures/vdocipher/video-pre-upload.json";
import queued from "../../../test/fixtures/vdocipher/video-queued.json";
import ready from "../../../test/fixtures/vdocipher/video-ready.json";

import { createVdoCipherClient } from "./client";
import { VDOCIPHER_PLAYER_ORIGIN, vdoCipherPlayerUrl } from "./hosts";

// The real video service (Phase 5, ticket 02; ADR 0013), over VdoCipher's
// server API. Every test answers from a fixture through an injected fetch: no
// test ever calls VdoCipher. The fixtures follow VdoCipher's documented
// examples, with fake ids and values.

const SECRET = "fake-vdocipher-secret-test-only";
const VIDEO = "1234567890abcdef1234567890abcdef";

const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

/** A client whose fetch answers `response` (or throws it), keeping each request. */
function clientAnswering(response: Response | Error) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  const log = vi.fn<(message: string) => void>();
  const client = createVdoCipherClient({ apiSecret: SECRET, fetch, log });
  const request = () => {
    const [url, init] = fetch.mock.calls[0] ?? [];
    return {
      url: String(url),
      method: init?.method ?? "GET",
      headers: new Headers(init?.headers),
      body: typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : init?.body,
    };
  };
  return { client, fetch, log, request };
}

/** Pure: everything a test's client sent and logged, for checking the secret never leaks. */
const everythingBut = (headers: Headers, rest: unknown) =>
  JSON.stringify({ rest, headers: [...headers].filter(([name]) => name !== "authorization") });

describe("the VdoCipher client", () => {
  it("is the real video service", () => {
    expect(clientAnswering(answer(200, {})).client.kind).toBe("vdocipher");
  });

  describe("upload permission", () => {
    it("asks for credentials with the title, and gives the upload host's form fields and the video id", async () => {
      const { client, request } = clientAnswering(answer(200, credentials));
      const permission = await client.uploadPermission("Beams in flexure");
      const sent = request();
      expect(sent.method).toBe("PUT");
      expect(sent.url).toBe("https://dev.vdocipher.com/api/videos?title=Beams+in+flexure");
      expect(sent.headers.get("authorization")).toBe(`Apisecret ${SECRET}`);
      expect(permission).toEqual({
        videoId: VIDEO,
        target: {
          kind: "vdocipher",
          url: "https://vdo-ap-southeast.s3-accelerate.amazonaws.com",
          fields: [
            ["policy", credentials.clientPayload.policy],
            ["key", credentials.clientPayload.key],
            ["x-amz-signature", credentials.clientPayload["x-amz-signature"]],
            ["x-amz-algorithm", "AWS4-HMAC-SHA256"],
            ["x-amz-date", "20261128T000000Z"],
            ["x-amz-credential", credentials.clientPayload["x-amz-credential"]],
            ["success_action_status", "201"],
            ["success_action_redirect", ""],
          ],
        },
      });
    });

    it.each([
      ["an upload link off VdoCipher's storage host", "https://uploads.example.com"],
      ["a plain http upload link", "http://vdo-ap-southeast.s3-accelerate.amazonaws.com"],
      ["no upload link", ""],
    ])("refuses %s", async (_case, uploadLink) => {
      const { client, log } = clientAnswering(
        answer(200, {
          ...credentials,
          clientPayload: { ...credentials.clientPayload, uploadLink },
        }),
      );
      expect(await client.uploadPermission("A")).toBeNull();
      expect(log).toHaveBeenCalledOnce();
    });

    it("maps an error, a bad answer or no answer to no permission, logging why without the secret", async () => {
      for (const response of [
        answer(500, refused),
        answer(200, { videoId: VIDEO }),
        new TypeError("fetch failed"),
      ]) {
        const { client, log } = clientAnswering(response);
        expect(await client.uploadPermission("A")).toBeNull();
        expect(log).toHaveBeenCalledOnce();
        expect(JSON.stringify(log.mock.calls)).not.toContain(SECRET);
      }
    });
  });

  describe("what kind of refusal an upload permission gets", () => {
    it.each([
      [403, "Storage limit reached", "quota"],
      [400, "You have exceeded your storage", "quota"],
      [402, "Upload quota is used up", "quota"],
      [401, "Invalid credentials", "unauthorised"],
      [403, "Forbidden", "unauthorised"],
    ])("reads HTTP %i %j as %s", async (status, message, reason) => {
      const { client } = clientAnswering(answer(status, { message }));
      expect(await client.uploadPermission("A")).toEqual({ refused: reason });
    });

    it.each([
      [400, "Title is too long"],
      [400, "Storage region isn't valid"],
      [429, "Request quota exceeded"],
      [500, "Storage limit service is down"],
    ])("leaves HTTP %i %j as no permission, with no reason", async (status, message) => {
      const { client } = clientAnswering(answer(status, { message }));
      expect(await client.uploadPermission("A")).toBeNull();
    });
  });

  describe("why VdoCipher refused, in the log (UAT V-07)", () => {
    const refusing = (client: ReturnType<typeof createVdoCipherClient>) => ({
      "upload permission": () => client.uploadPermission("A"),
      "a playback pass": () => client.playbackPass(VIDEO, "editor@example.com"),
      "a delete": () => client.deleteVideo(VIDEO),
    });

    it.each([
      [
        "upload permission",
        "VdoCipher didn't give upload permission (HTTP 403: Storage limit reached).",
      ],
      [
        "a playback pass",
        `VdoCipher didn't give a playback pass for video ${VIDEO} (HTTP 403: Storage limit reached).`,
      ],
      ["a delete", `VdoCipher didn't delete video ${VIDEO} (HTTP 403: Storage limit reached).`],
    ] as const)("logs the status and VdoCipher's message for %s", async (job, line) => {
      const { client, log } = clientAnswering(
        answer(403, { message: "Storage limit reached", rawField: "raw-answer" }),
      );
      await refusing(client)[job]();
      expect(log.mock.calls).toEqual([[line]]);
    });

    it.each([
      ["a body that isn't JSON", "<html>Bad gateway</html>"],
      ["an empty body", ""],
      ["a null body", "null"],
      ["no message", '{"error":"raw-answer"}'],
      ["a message that isn't text", '{"message":{"detail":"raw-answer"}}'],
      ["a blank message", '{"message":" \\n "}'],
    ])("logs only the status for %s", async (_case, body) => {
      const { client, log } = clientAnswering(new Response(body, { status: 502 }));
      expect(await client.uploadPermission("A")).toBeNull();
      expect(log.mock.calls).toEqual([["VdoCipher didn't give upload permission (HTTP 502)."]]);
    });

    it("cuts a 2,000-character message to 200 characters", async () => {
      const { client, log } = clientAnswering(answer(400, { message: "x".repeat(2000) }));
      await client.uploadPermission("A");
      expect(log.mock.calls).toEqual([
        [`VdoCipher didn't give upload permission (HTTP 400: ${"x".repeat(200)}).`],
      ]);
    });

    it("takes the API secret out of the message, even where the cut would fall inside it", async () => {
      const { client, log } = clientAnswering(
        answer(401, { message: `Bad key ${SECRET}, sent as Apisecret ${SECRET}` }),
      );
      await client.uploadPermission("A");
      expect(log.mock.calls).toEqual([
        [
          "VdoCipher didn't give upload permission (HTTP 401: Bad key [secret], sent as Apisecret [secret]).",
        ],
      ]);

      const cut = clientAnswering(answer(401, { message: `${"x".repeat(180)}${SECRET}` }));
      await cut.client.uploadPermission("A");
      expect(cut.log).toHaveBeenCalledOnce();
      expect(JSON.stringify(cut.log.mock.calls)).not.toContain("fake-vdo");
    });

    it("keeps the log to one line, replacing newlines and control characters", async () => {
      const { client, log } = clientAnswering(
        answer(400, { message: "Bad\r\ntitle\u0000\u001b[31m here\u2028now" }),
      );
      await client.uploadPermission("A");
      expect(log.mock.calls).toEqual([
        ["VdoCipher didn't give upload permission (HTTP 400: Bad title [31m here now)."],
      ]);
    });

    it("still says no answer when VdoCipher doesn't answer in time", async () => {
      const { client, log } = clientAnswering(new DOMException("timed out", "TimeoutError"));
      expect(await client.uploadPermission("A")).toBeNull();
      expect(log.mock.calls).toEqual([["VdoCipher didn't give upload permission (no answer)."]]);
    });
  });

  describe("a video's status", () => {
    it("reads a ready video with its length in whole seconds", async () => {
      const { client, request } = clientAnswering(answer(200, ready));
      expect(await client.videoStatus(VIDEO)).toEqual({ status: "ready", seconds: 754 });
      expect(request().method).toBe("GET");
      expect(request().url).toBe(`https://dev.vdocipher.com/api/videos/${VIDEO}`);
      expect(request().headers.get("authorization")).toBe(`Apisecret ${SECRET}`);
    });

    it("reads Pre-Upload as still uploading, and Queued as processing", async () => {
      expect(await clientAnswering(answer(200, preUpload)).client.videoStatus(VIDEO)).toEqual({
        status: "uploading",
      });
      expect(await clientAnswering(answer(200, queued)).client.videoStatus(VIDEO)).toEqual({
        status: "processing",
      });
    });

    it("reads an error status as failed, and ready with no length as still processing", async () => {
      expect(
        await clientAnswering(answer(200, { ...ready, status: "Error" })).client.videoStatus(VIDEO),
      ).toEqual({ status: "failed" });
      expect(
        await clientAnswering(answer(200, { ...ready, length: 0 })).client.videoStatus(VIDEO),
      ).toEqual({ status: "processing" });
    });

    it("says unknown for an error, no answer, an answer about another video, or a malformed id", async () => {
      for (const response of [
        answer(404, refused),
        new TypeError("fetch failed"),
        answer(200, { ...ready, id: "another" }),
      ]) {
        expect(await clientAnswering(response).client.videoStatus(VIDEO)).toEqual({
          status: "unknown",
        });
      }
      const { client, fetch } = clientAnswering(answer(200, ready));
      expect(await client.videoStatus("../account")).toEqual({ status: "unknown" });
      expect(fetch).not.toHaveBeenCalled();
    });
  });

  describe("deleting a video", () => {
    it("deletes it by id", async () => {
      const { client, request } = clientAnswering(answer(200, { message: "Deleted" }));
      expect(await client.deleteVideo(VIDEO)).toBe(true);
      expect(request().method).toBe("DELETE");
      expect(request().url).toBe(`https://dev.vdocipher.com/api/videos?videos=${VIDEO}`);
      expect(request().headers.get("authorization")).toBe(`Apisecret ${SECRET}`);
    });

    it("says false when VdoCipher refuses or can't be reached, logging it", async () => {
      for (const response of [answer(400, refused), new TypeError("fetch failed")]) {
        const { client, log } = clientAnswering(response);
        expect(await client.deleteVideo(VIDEO)).toBe(false);
        expect(log).toHaveBeenCalledOnce();
      }
    });
  });

  describe("a playback pass", () => {
    const WATERMARK = "a@b.com · AYC-1234";
    /** The watermark twice, dark then light, so one reads on white slides and one on dark footage (UAT V-17). */
    const watermarkItems = (text: string) =>
      ["0x000000", "0xFFFFFF"].map((color) => ({
        type: "rtext",
        text,
        alpha: "0.50",
        color,
        size: "15",
        interval: "5000",
      }));

    it("asks for an OTP carrying the watermark as moving text, dark and light, and gives the OTP and playback info", async () => {
      const { client, request } = clientAnswering(answer(200, otp));
      const pass = await client.playbackPass(VIDEO, WATERMARK);
      expect(pass).toEqual({ kind: "vdocipher", otp: otp.otp, playbackInfo: otp.playbackInfo });
      const sent = request();
      expect(sent.method).toBe("POST");
      expect(sent.url).toBe(`https://dev.vdocipher.com/api/videos/${VIDEO}/otp`);
      expect(sent.headers.get("authorization")).toBe(`Apisecret ${SECRET}`);
      expect(sent.headers.get("content-type")).toBe("application/json");
      const body = sent.body as { ttl: number; annotate: string };
      expect(body.ttl).toBe(300);
      // annotate is itself JSON, serialised again (VdoCipher, Watermark).
      expect(JSON.parse(body.annotate)).toEqual(watermarkItems(WATERMARK));
    });

    it("keeps quotes, a backslash, < & and non-ASCII in the watermark as valid JSON, unchanged", async () => {
      const awkward = 'Ñoño "Q" \\ <b> & 日本 · AYC-1234';
      const { client, request } = clientAnswering(answer(200, otp));
      expect(await client.playbackPass(VIDEO, awkward)).not.toBeNull();
      const { annotate } = request().body as { annotate: string };
      const items = JSON.parse(annotate) as { text: string }[];
      expect(items).toEqual(watermarkItems(awkward));
      expect(items.map((item) => item.text)).toEqual([awkward, awkward]);
    });

    it.each(["../x", "", "abc/def", "a".repeat(65)])(
      "gives no pass for the malformed video id %j, without calling VdoCipher",
      async (videoId) => {
        const { client, fetch } = clientAnswering(answer(200, otp));
        expect(await client.playbackPass(videoId, WATERMARK)).toBeNull();
        expect(fetch).not.toHaveBeenCalled();
      },
    );

    it("gives no pass when VdoCipher refuses, and never puts the secret anywhere but the header", async () => {
      const { client, fetch, log, request } = clientAnswering(answer(403, refused));
      expect(await client.playbackPass(VIDEO, "editor@example.com")).toBeNull();
      const sent = request();
      expect(everythingBut(sent.headers, { url: sent.url, body: sent.body })).not.toContain(SECRET);
      expect(log).toHaveBeenCalledOnce();
      expect(JSON.stringify(log.mock.calls)).not.toContain(SECRET);
      expect(fetch).toHaveBeenCalledOnce();
    });

    it("gives no pass when VdoCipher can't be reached in time, logging it without the secret", async () => {
      const { client, log } = clientAnswering(new DOMException("timed out", "TimeoutError"));
      expect(await client.playbackPass(VIDEO, WATERMARK)).toBeNull();
      expect(log).toHaveBeenCalledOnce();
      expect(JSON.stringify(log.mock.calls)).not.toContain(SECRET);
    });

    it("gives no pass for an answer in the wrong shape, logging it without the secret or the answer", async () => {
      const { client, log } = clientAnswering(answer(200, { otp: "", rawField: "raw-answer" }));
      expect(await client.playbackPass(VIDEO, WATERMARK)).toBeNull();
      expect(log).toHaveBeenCalledOnce();
      const logged = JSON.stringify(log.mock.calls);
      expect(logged).not.toContain(SECRET);
      expect(logged).not.toContain("raw-answer");
    });
  });

  it("builds the embedded player's address on VdoCipher's player host", () => {
    expect(vdoCipherPlayerUrl({ otp: "a b", playbackInfo: "c+d" })).toBe(
      `${VDOCIPHER_PLAYER_ORIGIN}/v2/?otp=a+b&playbackInfo=c%2Bd`,
    );
  });
});
