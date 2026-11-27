import {
  GtcrnWorkletNode,
  loadGtcrn,
  RnnoiseWorkletNode,
  loadRnnoise,
} from '@sapphi-red/web-noise-suppressor';
import gtcrnWorkletUrl from '@sapphi-red/web-noise-suppressor/gtcrnWorklet.js?url';
import gtcrnWasmUrl from '@sapphi-red/web-noise-suppressor/gtcrn.wasm?url';
import rnnoiseWorkletUrl from '@sapphi-red/web-noise-suppressor/rnnoiseWorklet.js?url';
import rnnoiseWasmUrl from '@sapphi-red/web-noise-suppressor/rnnoise.wasm?url';
import rnnoiseSimdWasmUrl from '@sapphi-red/web-noise-suppressor/rnnoise_simd.wasm?url';
import { NoiseSuppressionMode } from '../types';

const registeredModules = new WeakMap<AudioContext, Set<string>>();
let cachedGtcrnWasm: ArrayBuffer | null = null;
let cachedRnnoiseWasm: ArrayBuffer | null = null;

async function ensureWorkletModule(ctx: AudioContext, url: string): Promise<void> {
  let loaded = registeredModules.get(ctx);
  if (!loaded) {
    loaded = new Set();
    registeredModules.set(ctx, loaded);
  }
  if (!loaded.has(url)) {
    await ctx.audioWorklet.addModule(url);
    loaded.add(url);
  }
}

export interface MicPipelineOptions {
  inputDeviceId: string;
  noiseMode: NoiseSuppressionMode;
  echoCancellation: boolean;
  autoGainControl: boolean;
  highPassFilter: boolean;
  antiClipLimiter: boolean;
  monitorEnabled: boolean;
}

export interface MicPipelineHandle {
  audioContext: AudioContext;
  rawStream: MediaStream;
  processedStream: MediaStream;
  analyser: AnalyserNode;
  activeMode: NoiseSuppressionMode;
  setGateOpen: (open: boolean) => void;
  setMonitorEnabled: (enabled: boolean) => void;
  destroy: () => void;
}

export function computeSpeechLevel(frequencyBins: Uint8Array): number {
  if (!frequencyBins.length) return 0;
  // Voice fundamental + intelligible formants sit mostly in ~180Hz-4.8kHz (bins 1..26 at 48kHz / fftSize 256)
  const startBin = 1;
  const endBin = Math.min(26, frequencyBins.length - 1);
  let sum = 0;
  let peak = 0;
  let count = 0;
  for (let i = startBin; i <= endBin; i++) {
    const v = frequencyBins[i];
    sum += v;
    if (v > peak) peak = v;
    count++;
  }
  const avg = count > 0 ? sum / count : 0;
  const metric = avg * 0.65 + peak * 0.35;
  return Math.min(100, Math.round((metric / 115) * 100));
}

export function createAudioContextSafe(): AudioContext {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  try {
    return new AudioCtx({ sampleRate: 48000, latencyHint: 'interactive' });
  } catch {
    return new AudioCtx({ latencyHint: 'interactive' });
  }
}

/**
 * Provides an active muted audio track so listen-only users (without physical mic)
 * can still complete bidirectional WebRTC audio negotiation and hear others.
 */
export function createSilentAudioStream(ctx: AudioContext): {
  stream: MediaStream;
  destroy: () => void;
} {
  const osc = ctx.createOscillator();
  const zeroGain = ctx.createGain();
  zeroGain.gain.value = 0;
  const dest = ctx.createMediaStreamDestination();
  osc.connect(zeroGain);
  zeroGain.connect(dest);
  try {
    osc.start();
  } catch {}

  return {
    stream: dest.stream,
    destroy: () => {
      try {
        osc.stop();
        osc.disconnect();
        zeroGain.disconnect();
        dest.disconnect();
      } catch {}
      dest.stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
    },
  };
}

/**
 * Builds a clean, low-latency studio microphone pipeline:
 * Mic -> HighPass (85Hz) -> AI Denoise (GTCRN/RNNoise) -> Anti-Clip Limiter -> Analyser -> Smooth Noise Gate -> WebRTC Stream
 */
export async function createMicPipeline(
  existingCtx: AudioContext | null,
  options: MicPipelineOptions
): Promise<MicPipelineHandle> {
  const useNeuralDenoise = options.noiseMode === 'gtcrn' || options.noiseMode === 'rnnoise';
  const useWebRtcNs = options.noiseMode === 'webrtc';

  let rawStream: MediaStream;
  try {
    rawStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: options.inputDeviceId !== 'default' ? { exact: options.inputDeviceId } : undefined,
        echoCancellation: options.echoCancellation,
        autoGainControl: options.autoGainControl,
        // Avoid double noise-suppression distortion when neural denoise is active
        noiseSuppression: useWebRtcNs,
        channelCount: { ideal: 1 },
        sampleRate: { ideal: 48000 },
        sampleSize: { ideal: 16 },
      },
    });
  } catch {
    try {
      rawStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: options.echoCancellation,
          autoGainControl: options.autoGainControl,
          noiseSuppression: useWebRtcNs,
        },
      });
    } catch {
      rawStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    }
  }

  const audioContext =
    existingCtx && existingCtx.state !== 'closed' ? existingCtx : createAudioContextSafe();

  if (audioContext.state === 'suspended') {
    await audioContext.resume().catch(() => {});
  }

  const source = audioContext.createMediaStreamSource(rawStream);
  let tail: AudioNode = source;
  const nodesToDisconnect: AudioNode[] = [source];
  let workletNode: GtcrnWorkletNode | RnnoiseWorkletNode | null = null;
  let activeMode: NoiseSuppressionMode = options.noiseMode;

  // 1. High-pass filter at 85Hz removes AC hum, desk rumble, and breath pops
  if (options.highPassFilter) {
    const hp = audioContext.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 85;
    hp.Q.value = 0.707;
    tail.connect(hp);
    tail = hp;
    nodesToDisconnect.push(hp);
  }

  // 2. Neural speech enhancement / noise isolation (GTCRN or RNNoise)
  if (useNeuralDenoise) {
    try {
      if (options.noiseMode === 'gtcrn') {
        if (!cachedGtcrnWasm) {
          cachedGtcrnWasm = await loadGtcrn({ url: gtcrnWasmUrl });
        }
        await ensureWorkletModule(audioContext, gtcrnWorkletUrl);
        workletNode = new GtcrnWorkletNode(audioContext, {
          maxChannels: 1,
          wasmBinary: cachedGtcrnWasm.slice(0),
        });
      } else {
        if (!cachedRnnoiseWasm) {
          cachedRnnoiseWasm = await loadRnnoise({
            url: rnnoiseWasmUrl,
            simdUrl: rnnoiseSimdWasmUrl,
          });
        }
        await ensureWorkletModule(audioContext, rnnoiseWorkletUrl);
        workletNode = new RnnoiseWorkletNode(audioContext, {
          maxChannels: 1,
          wasmBinary: cachedRnnoiseWasm.slice(0),
        });
      }
      tail.connect(workletNode);
      tail = workletNode;
      nodesToDisconnect.push(workletNode);
    } catch (err) {
      console.warn('AI noise suppressor init failed, falling back to WebRTC filter:', err);
      activeMode = 'webrtc';
      const rawTrack = rawStream.getAudioTracks()[0];
      if (rawTrack?.applyConstraints) {
        rawTrack.applyConstraints({ noiseSuppression: true }).catch(() => {});
      }
    }
  }

  // 3. Anti-clip limiter prevents distortion / crackling on loud speech peaks
  if (options.antiClipLimiter) {
    const compressor = audioContext.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 12;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.15;
    tail.connect(compressor);
    tail = compressor;
    nodesToDisconnect.push(compressor);
  }

  // 4. Analyser sits BEFORE the transmission gate so VAD detects speech onset immediately
  const analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.45;
  tail.connect(analyser);
  nodesToDisconnect.push(analyser);

  // 5. Smooth soft-envelope Noise Gate (eliminates silence hiss without clipping word starts/ends)
  const gateGain = audioContext.createGain();
  gateGain.gain.value = 1;
  tail.connect(gateGain);
  nodesToDisconnect.push(gateGain);

  // 6. Destination stream sent to WebRTC peers
  const destination = audioContext.createMediaStreamDestination();
  gateGain.connect(destination);
  nodesToDisconnect.push(destination);

  // 7. Optional local monitor (Hear Yourself)
  const monitorGain = audioContext.createGain();
  monitorGain.gain.value = options.monitorEnabled ? 0.85 : 0;
  gateGain.connect(monitorGain);
  monitorGain.connect(audioContext.destination);
  nodesToDisconnect.push(monitorGain);

  let currentGateOpen = true;

  return {
    audioContext,
    rawStream,
    processedStream: destination.stream,
    analyser,
    activeMode,
    setGateOpen: (open: boolean) => {
      if (open === currentGateOpen) return;
      currentGateOpen = open;
      const now = audioContext.currentTime;
      // Fast 8ms attack to avoid cutting consonants, smooth 45ms release to prevent pops
      gateGain.gain.setTargetAtTime(open ? 1 : 0, now, open ? 0.008 : 0.045);
    },
    setMonitorEnabled: (enabled: boolean) => {
      const now = audioContext.currentTime;
      monitorGain.gain.setTargetAtTime(enabled ? 0.85 : 0, now, 0.02);
    },
    destroy: () => {
      try {
        workletNode?.destroy();
      } catch {}
      nodesToDisconnect.forEach((node) => {
        try {
          node.disconnect();
        } catch {}
      });
      rawStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      destination.stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
    },
  };
}

/**
 * Tunes WebRTC SDP to prioritize high-clarity Opus voice with FEC (Forward Error Correction)
 * and stable packet pacing.
 */
export function optimizeOpusSdp(sdp: string): string {
  if (!sdp) return sdp;
  const lines = sdp.split('\r\n');
  let opusPayloadType: string | null = null;

  for (const line of lines) {
    const match = line.match(/^a=rtpmap:(\d+)\s+opus\/48000/i);
    if (match) {
      opusPayloadType = match[1];
      break;
    }
  }

  if (!opusPayloadType) return sdp;

  const fmtpPrefix = `a=fmtp:${opusPayloadType} `;
  let foundFmtp = false;

  const updated = lines.map((line) => {
    if (!line.startsWith(fmtpPrefix)) return line;
    foundFmtp = true;
    const rawParams = line.slice(fmtpPrefix.length).trim();
    const paramMap = new Map<string, string>();
    rawParams.split(';').forEach((pair) => {
      const idx = pair.indexOf('=');
      if (idx > 0) {
        paramMap.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
      }
    });
    paramMap.set('useinbandfec', '1');
    paramMap.set('usedtx', '0');
    paramMap.set('stereo', '0');
    paramMap.set('sprop-stereo', '0');
    paramMap.set('maxaveragebitrate', '64000');
    paramMap.set('ptime', '20');
    paramMap.set('maxptime', '20');

    const serialized = Array.from(paramMap.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join(';');
    return `${fmtpPrefix}${serialized}`;
  });

  if (!foundFmtp) {
    const rtpmapLine = `a=rtpmap:${opusPayloadType}`;
    const idx = updated.findIndex((l) => l.startsWith(rtpmapLine));
    if (idx !== -1) {
      updated.splice(
        idx + 1,
        0,
        `${fmtpPrefix}minptime=10;useinbandfec=1;usedtx=0;maxaveragebitrate=64000;ptime=20;maxptime=20`
      );
    }
  }

  return updated.join('\r\n');
}
