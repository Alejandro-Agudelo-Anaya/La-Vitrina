import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const locale =
    (await request.formData()).get("locale") === "en" ? "en" : "es";
  const response = NextResponse.redirect(
    new URL(`/${locale}/account`, request.url),
    303,
  );
  const sessions = request.cookies
    .getAll()
    .filter((c) => c.name.endsWith("amplifygen3.session_token"));
  for (const cookie of sessions)
    response.cookies.set(cookie.name, "", {
      secure: cookie.name.startsWith("__"),
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
  if (sessions.length && process.env.AMPLIFY_BACKEND_URL) {
    await fetch(process.env.AMPLIFY_BACKEND_URL + "/auth/sign-out", {
      method: "POST",
      headers: {
        apikey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "",
        origin: request.nextUrl.origin,
        cookie: sessions
          .map((c) => c.name + "=" + encodeURIComponent(c.value))
          .join("; "),
        "content-type": "application/json",
      },
      body: "{}",
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
  }
  return response;
}
