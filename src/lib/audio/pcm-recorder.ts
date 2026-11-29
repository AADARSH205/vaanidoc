export function float32ToInt16Pcm(samples: Float32Array): Int16Array {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    out[i] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
  }
  return out;
}

export function downsampleTo16kHz(samples: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === 16000 || inputSampleRate <= 0) return samples;
  const ratio = inputSampleRate / 16000;
  const outLength = Math.max(1, Math.floor(samples.length / ratio));
  const out = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const srcIdx = i * ratio;
    const low = Math.floor(srcIdx);
    const high = Math.min(samples.length - 1, low + 1);
    const frac = srcIdx - low;
    out[i] = samples[low] * (1 - frac) + samples[high] * frac;
  }
  return out;
}

export function computeRmsEnergy(samples: Int16Array | Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  const isInt16 = samples instanceof Int16Array;
  for (let i = 0; i < samples.length; i++) {
    const v = isInt16 ? samples[i] / 32768 : samples[i];
    sumSq += v * v;
  }
  return Math.sqrt(sumSq / samples.length);
}

/** Computes mean-subtracted AC RMS to reject silent buffers and flat electrical DC hum. */
export function computeAcRmsEnergy(samples: Int16Array | Float32Array): number {
  if (samples.length === 0) return 0;
  const isInt16 = samples instanceof Int16Array;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += isInt16 ? samples[i] / 32768 : samples[i];
  }
  const mean = sum / samples.length;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const diff = (isInt16 ? samples[i] / 32768 : samples[i]) - mean;
    sumSq += diff * diff;
  }
  return Math.sqrt(sumSq / samples.length);
}

export function isUtteranceTooQuietOrShort(pcm: Int16Array, sampleRate = 16000): boolean {
  const minSamples = Math.floor(sampleRate * 0.5);
  if (pcm.length < minSamples) return true;
  if (computeRmsEnergy(pcm) < 0.008) return true;
  return computeAcRmsEnergy(pcm) < 0.006;
}

export function encodeWavFromInt16(pcm: Int16Array, sampleRate = 16000): Uint8Array {
  const dataBytes = pcm.byteLength;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, dataBytes, true);

  new Uint8Array(buffer, 44).set(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength));
  return new Uint8Array(buffer);
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function int16ToBase64(pcm: Int16Array): string {
  return uint8ToBase64(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength));
}

export class BrowserPcmRecorder {
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private chunks: Int16Array[] = [];

  async start(onPcmChunk?: (chunk: Int16Array) => void): Promise<void> {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      throw new DOMException("Microphone capture is unavailable in this browser.", "NotSupportedError");
    }

    this.chunks = [];
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        sampleRate: 16000,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });

    this.audioCtx = new AudioContext({ sampleRate: 16000 });
    await this.audioCtx.audioWorklet.addModule("/audio/pcm-worklet.js");

    this.sourceNode = this.audioCtx.createMediaStreamSource(this.stream);
    this.workletNode = new AudioWorkletNode(this.audioCtx, "vaanidoc-pcm-worklet");
    const rate = this.audioCtx.sampleRate;

    this.workletNode.port.onmessage = (ev: MessageEvent<Float32Array>) => {
      const downsampled = downsampleTo16kHz(ev.data, rate);
      const pcm = float32ToInt16Pcm(downsampled);
      this.chunks.push(pcm);
      onPcmChunk?.(pcm);
    };

    this.sourceNode.connect(this.workletNode);
  }

  private mergeAndWipeChunks(): Int16Array {
    const total = this.chunks.reduce((acc, c) => acc + c.length, 0);
    const merged = new Int16Array(total);
    let offset = 0;
    for (const c of this.chunks) {
      merged.set(c, offset);
      offset += c.length;
    }
    this.chunks = [];
    return merged;
  }

  private teardownAudio(): void {
    this.workletNode?.disconnect();
    this.sourceNode?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.audioCtx?.close();
    this.workletNode = null;
    this.sourceNode = null;
    this.stream = null;
    this.audioCtx = null;
  }

  stop(): { pcm: Int16Array; wavBytes: Uint8Array; isTooQuietOrShort: boolean } {
    this.teardownAudio();
    const pcm = this.mergeAndWipeChunks();
    const isTooQuietOrShort = isUtteranceTooQuietOrShort(pcm, 16000);
    const wavBytes = encodeWavFromInt16(pcm, 16000);
    return { pcm, wavBytes, isTooQuietOrShort };
  }

  cancel(): void {
    this.teardownAudio();
    this.chunks = [];
  }
}
