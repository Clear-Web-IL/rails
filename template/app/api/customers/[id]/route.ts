import { getInjection } from "@/src/composition/container";
import { bearerToken } from "@/api/bearer";
import { errorResponse } from "@/api/errors";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const profile = await getInjection("getProfileController")(principal, id);
    return Response.json(profile);
  } catch (error) {
    return errorResponse(error, "Invalid customer query");
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const profile = await getInjection("deleteCustomerController")(
      principal,
      id,
    );
    return Response.json(profile);
  } catch (error) {
    return errorResponse(error, "Invalid customer", "Customer in use");
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const profile = await getInjection("updateProfileController")(
      principal,
      id,
      body,
    );
    return Response.json(profile);
  } catch (error) {
    return errorResponse(error, "Invalid customer profile");
  }
}
