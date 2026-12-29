import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === "/presight-logo.jpeg") return NextResponse.next();
  const t = req.cookies.get("session")?.value;
  try {
    if (!t) throw 0;
    await jwtVerify(t, new TextEncoder().encode(process.env.SESSION_SECRET));
    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL("/login", req.url));
  }
}

export const config = { matcher: ["/((?!login|_next|favicon.ico).*)"] };
