import { getInjection } from "@/di/container";
import { InputParseError } from "@/src/entities/errors/common";

export async function GET() {
  try {
    const health = await getInjection("IGetHealthController")();
    return Response.json(health);
  } catch (error) {
    if (error instanceof InputParseError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return Response.json({ error: "Unexpected error" }, { status: 500 });
  }
}
