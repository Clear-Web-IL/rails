import { demoAuthEnabled } from "@/src/core/env";

export async function GET() {
  return Response.json({ demoAuth: demoAuthEnabled() });
}
