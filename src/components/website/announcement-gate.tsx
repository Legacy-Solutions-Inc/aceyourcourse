import { DISMISSED_ANNOUNCEMENT_KEY } from "@/lib/announcement";

/** A value as a literal in an inline script: no "<", so it can't end the tag. */
const literal = (value: string) => JSON.stringify(value).replace(/</g, "\\u003c");

/**
 * Hides a dismissed announcement as the page loads. The server can't see
 * storage, so it always sends the bar, and React hides a dismissed one only
 * once it runs: without this the bar flashes on every reload. The script runs
 * before the browser reaches the bar, so it goes right before it. It hides
 * that one id only, so a new announcement still shows; with storage blocked it
 * does nothing and the bar shows.
 *
 * There's no cookie to tell the server, on purpose: the Privacy Policy says
 * the Website sets none.
 */
export function AnnouncementGate({ id, nonce }: { id: string; nonce: string | undefined }) {
  const rule = `[data-announcement-id=${JSON.stringify(id)}]{display:none}`;
  const script = `try{if(localStorage.getItem(${literal(DISMISSED_ANNOUNCEMENT_KEY)})===${literal(id)}){var s=document.createElement("style");s.textContent=${literal(rule)};document.head.appendChild(s)}}catch(e){}`;
  return (
    <script
      nonce={nonce}
      // Browsers hide a nonce from the DOM once the page loads, so hydration
      // always sees nonce="" here. That mismatch is expected and harmless.
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}
