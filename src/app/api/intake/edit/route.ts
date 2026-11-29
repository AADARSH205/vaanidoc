import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { recomputeAndPersistIntake } from "@/lib/ai/intake-coordinator";
import { getIntakeRepository } from "@/lib/db/repository";
import { handleRouteError, requirePatientTokenHash } from "@/lib/http/route-errors";

const EditSchema = z.object({
  consultationId: z.string().uuid(),
  targetType: z.enum(["transcript", "answer"]),
  targetKey: z.string().min(1).max(64),
  newText: z.string().min(1).max(4000),
  editSource: z.enum(["text", "voice"]).default("text"),
});

export async function POST(req: NextRequest) {
  try {
    const tokenHash = requirePatientTokenHash(req);
    const body = EditSchema.parse(await req.json());
    const repo = getIntakeRepository();

    const updated = await repo.applyCorrection(body.consultationId, tokenHash, {
      targetType: body.targetType,
      targetKey: body.targetKey,
      newText: body.newText.trim(),
      editSource: body.editSource,
    });

    const result = await recomputeAndPersistIntake(repo, updated, tokenHash);
    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
