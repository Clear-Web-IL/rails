import { validateRuntimeEnv } from "@/src/core/env";
import { connectDatabase } from "@/src/composition/db/connection";

export async function GET() {
  try {
    validateRuntimeEnv();
    const url = process.env.DATABASE_URL;
    if (!url) {
      if (process.env.NODE_ENV === "production") {
        return Response.json(
          { ready: false, code: "unavailable" },
          { status: 503 },
        );
      }
      return Response.json({ ready: true, storage: "memory" });
    }
    const database = connectDatabase(url);
    try {
      await database.ping();
    } finally {
      await database.close();
    }
    return Response.json({ ready: true, storage: "postgres" });
  } catch {
    return Response.json({ ready: false, code: "unavailable" }, { status: 503 });
  }
}
