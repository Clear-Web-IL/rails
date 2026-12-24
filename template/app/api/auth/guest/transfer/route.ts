import { getInjection } from "@/src/composition/container";
import { bearerToken } from "@/api/bearer";
import { errorResponse } from "@/api/errors";
import { InvalidAccount } from "@/src/core/errors";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const token =
      body && typeof body === "object" && "verificationToken" in body
        ? String(body.verificationToken)
        : "";
    if (!token) throw new InvalidAccount();
    return Response.json(
      await getInjection("transferGuestAppointments")(principal, token),
    );
  } catch (error) {
    return errorResponse(error, "Invalid account");
  }
}
