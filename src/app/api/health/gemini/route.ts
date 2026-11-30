import { NextResponse, type NextRequest } from "next/server";
import { GEMINI_HEALTHCHECK_MODELS } from "@/lib/ai/gemini-models";
import { getRuntimeMode } from "@/lib/env";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError } from "@/lib/http/route-errors";

export const dynamic = "force-dynamic";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com";
const MODEL_TIMEOUT_MS = 8_000;

type ModelPurpose = (typeof GEMINI_HEALTHCHECK_MODELS)[number]["purpose"];

interface ModelCheck {
  model: string;
  purpose: ModelPurpose;
  ok: boolean;
  httpStatus: number | null;
  latencyMs: number | null;
  error?:
    | "not_configured"
    | "model_not_found"
    | "auth_rejected"
    | "rate_limited"
    | "unreachable"
    | "unexpected_status";
}

/**
 * Read-only Gemini readiness probe. It issues GET metadata requests only:
 * no generation, no token minting, no database access, no API key exposure.
 */
export async function GET(req: NextRequest) {
  try {
    enforceRateLimit(req, "health:gemini", 6, 60_000);
    const checkedAt = new Date().toISOString();

    if (!getRuntimeMode().hasLiveGemini) {
      return NextResponse.json(
        {
          ok: false,
          configured: false,
          checkedAt,
          models: GEMINI_HEALTHCHECK_MODELS.map((entry) => ({
            ...entry,
            ok: false,
            httpStatus: null,
            latencyMs: null,
            error: "not_configured" as const,
          })),
          error: "GEMINI_API_KEY is not configured.",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
    const models = await Promise.all(
      GEMINI_HEALTHCHECK_MODELS.map((entry) => checkModel(entry.model, entry.purpose, apiKey))
    );
    const ok = models.every((entry) => entry.ok);

    return NextResponse.json(
      { ok, configured: true, checkedAt, models },
      { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

async function checkModel(
  model: string,
  purpose: ModelPurpose,
  apiKey: string
): Promise<ModelCheck> {
  const startedAt = Date.now();
  try {
    const res = await fetch(`${GEMINI_API_BASE}/v1beta/models/${encodeURIComponent(model)}`, {
      method: "GET",
      headers: { "x-goog-api-key": apiKey },
      cache: "no-store",
      signal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
    });
    // Drain the small metadata/error body so the connection can be reused.
    await res.text().catch(() => undefined);
    const latencyMs = Date.now() - startedAt;

    if (res.ok) {
      return { model, purpose, ok: true, httpStatus: res.status, latencyMs };
    }
    return {
      model,
      purpose,
      ok: false,
      httpStatus: res.status,
      latencyMs,
      error: mapError(res.status),
    };
  } catch {
    return {
      model,
      purpose,
      ok: false,
      httpStatus: null,
      latencyMs: Date.now() - startedAt,
      error: "unreachable",
    };
  }
}

function mapError(status: number): ModelCheck["error"] {
  if (status === 404) return "model_not_found";
  if (status === 401 || status === 403) return "auth_rejected";
  if (status === 429) return "rate_limited";
  return "unexpected_status";
}
