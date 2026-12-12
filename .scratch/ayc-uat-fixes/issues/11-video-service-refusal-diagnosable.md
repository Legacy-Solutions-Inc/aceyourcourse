# 11 — When the video service refuses, the log says why

**From UAT:** V-07 ("Replace video" always says "The video service didn't answer · Try again"). Replace and first upload run the same code: the refusal comes from VdoCipher's upload-permission call. The log only says "HTTP <status>", so the reason can't be seen.

**What to build:** When VdoCipher refuses upload permission (or a playback pass, or a delete), log VdoCipher's own error message, sanitised: its `message` field only, at most 200 characters, never the secret or the full raw body. A refused upload permission also shows the Editor a clearer message for the common cases (quota or storage full, unauthorised key) when VdoCipher's answer makes the case clear. Otherwise the current message stays.

**Blocked by:** None. The real cause is found once this is deployed and the logs are read.

**Status:** ready-for-agent

- [ ] The log line includes the status and VdoCipher's sanitised message
- [ ] Sad path: a non-JSON body, a missing message field, a 2,000-character message or a message containing the secret string → the log is safe (truncated, with the secret never present)
- [ ] The Admin message stays "didn't answer" for timeouts and unknown errors
