import { describe, expect, it } from "vitest";
import {
  float32ToInt16Pcm,
  computeRmsEnergy,
  encodeWavFromInt16,
  isUtteranceTooQuietOrShort,
} from "@/lib/audio/pcm-recorder";

describe("PCM audio capture helpers", () => {
  it("clamps Float32 [-1, 1] samples accurately to Int16 PCM", () => {
    const pcm = float32ToInt16Pcm(new Float32Array([-1.5, -1, 0, 0.5, 1, 1.5]));
    expect(pcm[0]).toBe(-32768);
    expect(pcm[1]).toBe(-32768);
    expect(pcm[2]).toBe(0);
    expect(pcm[3]).toBeGreaterThan(16000);
    expect(pcm[4]).toBe(32767);
    expect(pcm[5]).toBe(32767);
  });

  it("flags <0.5s or near-silent recordings as empty and accepts audible speech", () => {
    const tooShort = new Int16Array(4000).fill(5000); // 0.25s at 16kHz
    expect(isUtteranceTooQuietOrShort(tooShort, 16000)).toBe(true);

    const silent = new Int16Array(16000).fill(5); // 1s silence
    expect(computeRmsEnergy(silent)).toBeLessThan(0.01);
    expect(isUtteranceTooQuietOrShort(silent, 16000)).toBe(true);

    const audible = new Int16Array(16000);
    for (let i = 0; i < audible.length; i++) {
      audible[i] = Math.round(Math.sin(i / 8) * 12000);
    }
    expect(isUtteranceTooQuietOrShort(audible, 16000)).toBe(false);
  });

  it("encodes a valid 44-byte RIFF/WAVE PCM header matching payload length", () => {
    const pcm = new Int16Array([100, -200, 300, -400]);
    const wav = encodeWavFromInt16(pcm, 16000);
    expect(wav.byteLength).toBe(44 + pcm.byteLength);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe("WAVE");
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    expect(view.getUint32(4, true)).toBe(36 + pcm.byteLength);
    expect(view.getUint32(24, true)).toBe(16000);
    expect(view.getUint32(40, true)).toBe(pcm.byteLength);
  });
});
