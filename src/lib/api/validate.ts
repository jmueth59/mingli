// P1 #10 — zod 集中验证 helper
// 用法: const body = await parseBody(req, MySchema); 返回 data 或 400
import { NextRequest } from "next/server";
import { z, ZodTypeAny, ZodError } from "zod";

export async function parseBody<T extends ZodTypeAny>(
  req: NextRequest,
  schema: T
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: Response }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return {
      ok: false,
      response: Response.json({ error: "Invalid JSON" }, { status: 400 }),
    };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    return {
      ok: false,
      response: Response.json(
        {
          error: "Validation failed",
          details: result.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      ),
    };
  }
  return { ok: true, data: result.data };
}

// 复用 zod 错误
export { ZodError };
