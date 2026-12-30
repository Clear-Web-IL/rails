import { contactEnabled, deliverContact } from "@/src/core/contact";

export async function GET() {
  return Response.json({ enabled: contactEnabled() });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const key =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const result = deliverContact(body, key);
  if (result.status === 202) {
    return Response.json({ delivered: true }, { status: 202 });
  }
  return Response.json(
    { error: result.error, code: result.code },
    { status: result.status },
  );
}
