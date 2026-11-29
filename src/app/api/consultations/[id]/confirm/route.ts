import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  clearPatientSessionCookie,
  getPatientSessionFromRequest,
  hashSessionToken,
} from "@/lib/auth/patient-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { handleRouteError } from "@/lib/http/route-errors";

const ConfirmSchema = z.object({
  idempotencyKey: z.string().min(4).max(128),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = ConfirmSchema.parse(await req.json());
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
