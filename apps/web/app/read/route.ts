import { markAllRead } from "../../lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  markAllRead(new Date().toISOString());
  return new Response(null, { status: 303, headers: { Location: new URL("/", request.url).toString() } });
}