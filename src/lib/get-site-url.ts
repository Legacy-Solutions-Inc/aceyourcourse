import { env } from "@/env";

export function getSiteURL(): string {
  let url =
    env.NEXT_PUBLIC_SITE_URL ?? // Set this to your site URL in production env.
    env.NEXT_PUBLIC_VERCEL_URL ?? // Automatically set by Vercel.
    "http://localhost:3000/";
  // Make sure to include `https://` when not localhost.
  url = url.includes("http") ? url : `https://${url}`;
  // Make sure to include a trailing `/`.
  url = url.endsWith("/") ? url : `${url}/`;
  return url;
}

/**
 * Pure: a page's address as the Admin shows it: the site's host and the path,
 * with no scheme and no trailing slash, e.g. "www.aceyourcourse.com/exams/ce",
 * and the bare host for Home.
 */
export function siteAddress(path: string): string {
  const host = getSiteURL()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
  return `${host}${path}`.replace(/\/$/, "");
}
