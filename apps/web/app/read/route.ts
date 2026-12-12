import { markAllRead } from "../../lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    markAllRead(new Date().toISOString());
  } catch (error) {
    console.error(error);
  }
  return new Response(null, { status: 303, headers: { Location: new URL("/", request.url).toString() } });
}