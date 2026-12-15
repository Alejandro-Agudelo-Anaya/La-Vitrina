import type { NextResponse } from "next/server";

export function transferAuthCookies(response: NextResponse, setCookieHeaders: string[]) {
  for (const line of setCookieHeaders) {
    const [pair, ...attributes] = line.split(";");
    const separator = pair.indexOf("=");
    if (separator < 0) continue;
    const name = pair.slice(0, separator).trim();
    const encodedValue = pair.slice(separator + 1);
    if (!name.endsWith("amplifygen3.session_token") || !encodedValue) continue;

    const maxAgeValue = attributes
      .find((attribute) => attribute.trim().toLowerCase().startsWith("max-age="))
      ?.split("=")[1];
    response.cookies.set(name, decodeURIComponent(encodedValue), {
      httpOnly: true,
      secure: name.startsWith("__"),
      sameSite: "lax",
      path: "/",
      maxAge: maxAgeValue ? Number(maxAgeValue) : undefined,
    });
  }
}
