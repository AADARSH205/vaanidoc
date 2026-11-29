import type { ConsultationDetail, ConsultationRecord } from "@/lib/clinical/types";

/**
 * Strips server-only session token hashes and idempotency tokens before sending records to browsers (OWASP API3).
 */
export function toSafeConsultationRecord<T extends ConsultationRecord>(
  record: T
): Omit<T, "session_token_hash" | "idempotency_key"> {
  const clone = { ...record } as Record<string, unknown>;
  delete clone.session_token_hash;
  delete clone.idempotency_key;
  return clone as Omit<T, "session_token_hash" | "idempotency_key">;
}

export function toSafeConsultationDetail(
  detail: ConsultationDetail
): Omit<ConsultationDetail, "session_token_hash" | "idempotency_key"> {
  return toSafeConsultationRecord(detail);
}
