import { getInjection } from "@/di/container";

export async function GET() {
  try {
    const catalog = await getInjection("IGetServicesController")();
    return Response.json(catalog);
  } catch {
    return Response.json({ error: "Unexpected error" }, { status: 500 });
  }
}
