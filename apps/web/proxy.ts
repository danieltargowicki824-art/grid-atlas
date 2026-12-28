import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { demoDecision } from "./lib/demo";

export function proxy(request: NextRequest) {
  const d = demoDecision(
    { DEMO_MODE: process.env.DEMO_MODE, DEMO_PASSWORD: process.env.DEMO_PASSWORD },
    request.nextUrl.pathname,
    request.headers.get("authorization"),
  );
  if (d === "pass") return NextResponse.next();
  if (d === "login") {
    return new NextResponse("Wymagane hasło (wersja testowa GRID ATLAS).", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="GRID ATLAS demo", charset="UTF-8"' },
    });
  }
  if (d === "blocked") {
    return new NextResponse("Ta strona jest wyłączona w wersji demo.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  return new NextResponse("Tryb demo źle skonfigurowany (hasło min. 8 znaków).", { status: 503 });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
