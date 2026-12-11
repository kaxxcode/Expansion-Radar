// Access control: HTTP Basic Auth in front of every route, including the JS
// bundles that contain data/prospects.json. Credentials come from env vars.
//
// - REVIEWER_USERNAME / REVIEWER_PASSWORD set  → login required
// - not set                                    → open to anyone with the link

import { NextResponse, type NextRequest } from "next/server";

function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export function proxy(req: NextRequest) {
  const user = process.env.REVIEWER_USERNAME;
  const pass = process.env.REVIEWER_PASSWORD;

  if (!user || !pass) return NextResponse.next();

  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const [u, ...rest] = atob(header.slice(6)).split(":");
      if (safeEqual(u, user) && safeEqual(rest.join(":"), pass)) {
        const res = NextResponse.next();
        res.headers.set("X-Robots-Tag", "noindex, nofollow");
        return res;
      }
    } catch {
      /* malformed header → challenge again */
    }
  }
  return new NextResponse("Authentication required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Expansion Radar", charset="UTF-8"' },
  });
}

// No matcher: runs on every request, including /_next/static assets.
