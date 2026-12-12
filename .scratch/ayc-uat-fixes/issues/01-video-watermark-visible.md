# 01 — Lesson video watermark readable on light and dark slides

**From UAT:** V-17 (9–10 Dec 2026)

**What to build:** While a Lesson video plays (Member App and the Admin Lesson preview), the viewer's watermark (email and short Member ID for Members, the Staff email for the preview) must be readable whatever is on screen, on white slides as well as dark footage. Today VdoCipher draws a single white drifting text at 60% opacity, which vanishes on the white lecture slides. The fix: the playback pass asks VdoCipher for **two** drifting copies of the same text, one dark and one light, so at least one is always readable.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

- [ ] The playback pass's `annotate` holds two `rtext` items with the same text: one dark (`0x000000`) and one light (`0xFFFFFF`), each at alpha `0.50`, size `15`, interval `5000`
- [ ] Member and Admin preview passes both get it (one shared code path)
- [ ] Sad paths unchanged and tested: a bad video id gets no pass and makes no call; a VdoCipher error or a wrong-shaped answer gives null and logs without the secret
- [ ] Sad path: watermark text with quotes, `<`, `&` or non-ASCII characters is still valid JSON in `annotate` and arrives unchanged
- [ ] Sample mode's sample player is unchanged
