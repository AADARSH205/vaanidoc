import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const { mockClientRef } = vi.hoisted(() => ({
  mockClientRef: { current: null as unknown },
}));

vi.mock("@/lib/db/supabase-server", () => ({
  createSupabaseServiceClient: () => mockClientRef.current,
  createSupabaseServerAuthClient: vi.fn(),
}));

import { SupabaseIntakeRepository } from "@/lib/db/repository";

describe("SupabaseIntakeRepository error handling & PostgREST query escaping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    mockClientRef.current = null;
  });

  it("escapes commas and parentheses in doctor queue search filter before calling .or()", async () => {
    const orMock = vi.fn().mockResolvedValue({ data: [], error: null });
    const orderMock = vi.fn(() => ({ or: orMock }));
    const inMock = vi.fn(() => ({ order: orderMock }));
    const eqMock = vi.fn(() => ({ in: inMock }));
    const selectMock = vi.fn(() => ({ eq: eqMock }));

    mockClientRef.current = {
      from: vi.fn(() => ({ select: selectMock })),
    };

    const repo = new SupabaseIntakeRepository();
    await repo.listConsultationsForDoctor("default-clinic", {
      status: "all",
      query: 'fever, cough)"',
    });

    expect(orMock).toHaveBeenCalledTimes(1);
    const filterArg = orMock.mock.calls[0]?.[0] as string;
    expect(filterArg).not.toContain("fever, cough)");
    expect(filterArg).toContain('"');
  });

  it("throws instead of silently succeeding when Supabase returns a write error in applyCorrection", async () => {
    const mockConsultation = {
      id: "11111111-1111-4111-8111-111111111111",
      session_token_hash: "tok-hash",
      status: "draft",
      original_transcript: "old",
      edited_transcript: "old",
    };

    mockClientRef.current = {
      from: vi.fn((table: string) => {
        if (table === "consultations") {
          return {
            select: () => ({
              eq: () => ({
                single: async () => ({ data: mockConsultation, error: null }),
              }),
            }),
            update: () => ({
              eq: async () => ({ error: { message: "db write timeout" } }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: [], error: null }),
            }),
          }),
        };
      }),
    };

    const repo = new SupabaseIntakeRepository();
    await expect(
      repo.applyCorrection("11111111-1111-4111-8111-111111111111", "tok-hash", {
        targetType: "transcript",
        targetKey: "main_transcript",
        newText: "updated",
        editSource: "text",
      })
    ).rejects.toThrow(/db write timeout/i);
  });
});
