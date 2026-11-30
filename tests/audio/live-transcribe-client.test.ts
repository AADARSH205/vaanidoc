import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const connectMock = vi.fn();

vi.mock("@google/genai", async () => {
  const actual = await vi.importActual<typeof import("@google/genai")>("@google/genai");
  return {
    ...actual,
    GoogleGenAI: vi.fn().mockImplementation(() => ({
      live: {
        connect: connectMock,
      },
    })),
  };
});

import { startLiveTranscribeSession } from "@/lib/audio/live-transcribe-client";

describe("startLiveTranscribeSession fallback resilience", () => {
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it("falls back to /api/intake/transcribe with full WAV when Live WS drops mid-utterance after partial text", async () => {
    const mockClose = vi.fn();
    let capturedCallbacks: {
      onmessage?: (msg: unknown) => void;
      onclose?: () => void;
      onerror?: () => void;
    } = {};

    connectMock.mockImplementation(async (params: { callbacks: typeof capturedCallbacks }) => {
      capturedCallbacks = params.callbacks;
      return {
        sendRealtimeInput: vi.fn(),
        close: mockClose,
      };
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ demoMode: false, token: "auth_tokens/live-1", model: "gemini-3.5-transcribe-live" }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ transcript: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.", uncertainSegments: [] }),
          { status: 200 }
        )
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const handle = await startLiveTranscribeSession({
      language: "mr",
      onInterim: vi.fn(),
      onFinalChunk: vi.fn(),
    });

    // Simulate partial transcript followed by unexpected server WebSocket drop
    capturedCallbacks.onmessage?.({
      serverContent: { inputTranscription: { text: "तीन दिवसांपासून" } },
    });
    capturedCallbacks.onclose?.();

    const fullResult = await handle.finish(new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0]));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/intake/transcribe");
    expect(fullResult).toBe("तीन दिवसांपासून ताप आणि घशात दुखत आहे.");
  });

  it("still transcribes through the server fallback when live token minting fails", async () => {
    connectMock.mockClear();
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ transcript: "दोन दिवसांपासून खोकला आहे.", uncertainSegments: [] }),
          { status: 200 }
        )
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const handle = await startLiveTranscribeSession({
      language: "mr",
      onInterim: vi.fn(),
      onFinalChunk: vi.fn(),
    });

    expect(connectMock).not.toHaveBeenCalled();

    const result = await handle.finish(new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0]));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/intake/transcribe");
    expect(result).toBe("दोन दिवसांपासून खोकला आहे.");
  });
});
