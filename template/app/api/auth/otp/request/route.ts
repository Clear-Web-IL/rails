import { getInjection } from "@/src/composition/container";
import { errorResponse } from "@/api/errors";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const requested = await getInjection("requestOtpController")(
      body,
      request.headers.get("x-forwarded-for") ?? "local",
    );
    const payload: { message: string; otp?: string } = {
      message: requested.message,
    };
    if (requested.otp) payload.otp = requested.otp;
    return Response.json(payload, { status: 202 });
  } catch (error) {
    return errorResponse(error, "Invalid account");
  }
}
