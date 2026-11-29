import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  clearPatientSessionCookie,
  getPatientSessionFromRequest,
  hashSessionToken,
} from "@/lib/auth/patient-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError, parseJsonBody } from "@/lib/http/route-errors";

const ConfirmSchema = z.object({
  idempotencyKey: z.string().min(4).max(128),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    enforceRateLimit(req, "consultations:confirm", 30, 60_000);
    const { id } = await context.params;
    const body = ConfirmSchema.parse(await parseJsonBody(req));
    const rawToken = getPatientSessionFromRequest(req);
    const tokenHash = rawToken ? hashSessionToken(rawToken) : null;

    const repo = getIntakeRepository();
    const receipt = await repo.confirmConsultation(id, tokenHash, body.idempotencyKey);

    const res = NextResponse.json(receipt, { status: 200 });
    clearPatientSessionCookie(res);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
