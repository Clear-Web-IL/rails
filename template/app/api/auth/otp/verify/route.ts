import { getInjection } from "@/src/composition/container";
import { errorResponse } from "@/api/errors";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const verified = await getInjection("verifyOtpController")(body);
    if ("token" in verified && verified.token) {
      const principal = await getInjection("identifyController")(verified.token);
      return Response.json({ token: verified.token, principal });
    }
    return Response.json(verified);
  } catch (error) {
    return errorResponse(error, "Invalid account");
  }
}
