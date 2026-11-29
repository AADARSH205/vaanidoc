import { NextResponse, type NextRequest } from "next/server";
import { mintLiveTranscribeToken } from "@/lib/ai/gemini-intake";
import { getIntakeRepository } from "@/lib/db/repository";
import { handleRouteError, requirePatientTokenHash } from "@/lib/http/route-errors";

export async function POST(req: NextRequest) {
  try {
    const tokenHash = requirePatientTokenHash(req);
    const repo = getIntakeRepository();
    const draft = await repo.findDraftByTokenHash(tokenHash);
    if (!draft) {
      return NextResponse.json(
        { error: "No active draft consultation found for session." },
        { status: 401 }
      );
    }

    const tokenPayload = await mintLiveTranscribeToken(draft.patient_language);
    return NextResponse.json(tokenPayload);
  } catch (err) {
    return handleRouteError(err);
  }
}
