import { useState, useEffect, useRef, useCallback } from 'react';
import Peer, { MediaConnection, DataConnection } from 'peerjs';
import {
  AudioDevice,
  Friend,
  Message,
  NoiseSuppressionMode,
  PttKeyConfig,
  RecentRoom,
  TurnServerConfig,
  VoiceInputMode,
} from '../types';
import { APP_CONFIG, DEFAULT_ICE_SERVERS, getPeerServerOptions } from '../config/appConfig';
import {
  computeSpeechLevel,
  createAudioContextSafe,
  createMicPipeline,
  createSilentAudioStream,
  MicPipelineHandle,
  optimizeOpusSdp,
} from '../audio/voicePipeline';
import { useLanguage } from '../i18n';

interface UseVoiceEngineProps {
  currentUser: Friend;
  onReceiveMessage?: (msg: Message) => void;
}

interface PeerPlaybackSlot {
  rawStream: MediaStream;
  rawAudio: HTMLAudioElement;
  boostAudio?: HTMLAudioElement;
  boostSource?: MediaStreamAudioSourceNode;
  boostGain?: GainNode;
  boostLimiter?: DynamicsCompressorNode;
  boostDest?: MediaStreamAudioDestinationNode;
}

const STORAGE_KEYS = {
  voiceInputMode: `${APP_CONFIG.storagePrefix}voice_input_mode`,
  pttConfig: `${APP_CONFIG.storagePrefix}ptt_config`,
  noiseMode: `${APP_CONFIG.storagePrefix}noise_mode`,
  echoCancel: `${APP_CONFIG.storagePrefix}echo_cancel`,
  autoGain: `${APP_CONFIG.storagePrefix}auto_gain`,
  highPass: `${APP_CONFIG.storagePrefix}high_pass`,
  antiClip: `${APP_CONFIG.storagePrefix}anti_clip`,
  vadThreshold: `${APP_CONFIG.storagePrefix}vad_threshold`,
  inputDevice: `${APP_CONFIG.storagePrefix}input_device`,
  outputDevice: `${APP_CONFIG.storagePrefix}output_device`,
  peerVolumes: `${APP_CONFIG.storagePrefix}peer_volumes`,
  peerMutes: `${APP_CONFIG.storagePrefix}peer_mutes`,
  turnConfig: `${APP_CONFIG.storagePrefix}turn_config`,
  recentRooms: `${APP_CONFIG.storagePrefix}recent_rooms`,
};

function readBool(key: string, fallback: boolean): boolean {
  try {
    const val = localStorage.getItem(key);
    return val === null ? fallback : val === 'true';
  } catch {
    return fallback;
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const val = localStorage.getItem(key);
    return val ? (JSON.parse(val) as T) : fallback;
  } catch {
    return fallback;
  }
}

function generateRoomCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function generateGuestId(): string {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${APP_CONFIG.guestPrefix}${randomPart}`;
}

export function useVoiceEngine({ currentUser, onReceiveMessage }: UseVoiceEngineProps) {
  const { t } = useLanguage();

  // Room & connection state
  const [inRoom, setInRoom] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [myPeerId, setMyPeerId] = useState('');
  const [activeRoomCode, setActiveRoomCode] = useState('');
  const [activeRoomName, setActiveRoomName] = useState('');
  const [connectedPeers, setConnectedPeers] = useState<Friend[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(() => t('app.statusIdle'));
  const [roomNotification, setRoomNotification] = useState<string | null>(null);

  const [requireApproval, setRequireApproval] = useState(false);
  const requireApprovalRef = useRef(false);
  useEffect(() => {
    requireApprovalRef.current = requireApproval;
  }, [requireApproval]);

  const [recentRooms, setRecentRooms] = useState<RecentRoom[]>(() =>
    readJson<RecentRoom[]>(STORAGE_KEYS.recentRooms, [])
  );

  // Audio controls
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [micMonitorEnabled, setMicMonitorEnabled] = useState(false);
  const [activeNoiseEngine, setActiveNoiseEngine] = useState<NoiseSuppressionMode>('gtcrn');

  // Input mode & PTT
  const [voiceInputMode, setVoiceInputMode] = useState<VoiceInputMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.voiceInputMode);
    return saved === 'ptt' ? 'ptt' : 'vad';
  });
  const [pttKeyConfig, setPttKeyConfig] = useState<PttKeyConfig>(() =>
    readJson<PttKeyConfig>(STORAGE_KEYS.pttConfig, { code: 'Space', label: 'Space' })
  );
  const [isPttPressed, setIsPttPressed] = useState(false);

  // Audio devices & DSP settings
  const [inputDevices, setInputDevices] = useState<AudioDevice[]>([]);
  const [outputDevices, setOutputDevices] = useState<AudioDevice[]>([]);
  const [selectedInputId, setSelectedInputId] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.inputDevice) || 'default'
  );
  const [selectedOutputId, setSelectedOutputId] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.outputDevice) || 'default'
  );
  const [noiseMode, setNoiseMode] = useState<NoiseSuppressionMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.noiseMode) as NoiseSuppressionMode | null;
    if (saved === 'gtcrn' || saved === 'rnnoise' || saved === 'webrtc' || saved === 'off') {
      return saved;
    }
    return 'gtcrn';
  });
  const [echoCancellation, setEchoCancellation] = useState(() => readBool(STORAGE_KEYS.echoCancel, true));
  const [autoGainControl, setAutoGainControl] = useState(() => readBool(STORAGE_KEYS.autoGain, true));
  const [highPassFilter, setHighPassFilter] = useState(() => readBool(STORAGE_KEYS.highPass, true));
  const [antiClipLimiter, setAntiClipLimiter] = useState(() => readBool(STORAGE_KEYS.antiClip, true));
  const [vadThreshold, setVadThreshold] = useState<number>(() => {
    const raw = Number(localStorage.getItem(STORAGE_KEYS.vadThreshold));
    return Number.isFinite(raw) && raw >= 0 && raw <= 50 ? raw : 10;
  });

  // Per-peer volume & local mute
  const [peerVolumes, setPeerVolumes] = useState<Record<string, number>>(() =>
    readJson<Record<string, number>>(STORAGE_KEYS.peerVolumes, {})
  );
  const [peerLocalMutes, setPeerLocalMutes] = useState<Record<string, boolean>>(() =>
    readJson<Record<string, boolean>>(STORAGE_KEYS.peerMutes, {})
  );

  // Optional custom TURN config
  const [turnConfig, setTurnConfig] = useState<TurnServerConfig>(() =>
    readJson<TurnServerConfig>(STORAGE_KEYS.turnConfig, {
      enabled: false,
      urls: '',
      username: '',
      credential: '',
    })
  );

  // Pending join requests when requireApproval is ON
  const [pendingJoinRequests, setPendingJoinRequests] = useState<{ peerId: string; user: Friend }[]>([]);

  // Refs for stable callbacks
  const peerRef = useRef<Peer | null>(null);
  const micPipelineRef = useRef<MicPipelineHandle | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const silentFallbackRef = useRef<{ stream: MediaStream; destroy: () => void } | null>(null);
  const pipelineInitSeqRef = useRef(0);
  const callsRef = useRef<Map<string, MediaConnection>>(new Map());
  const dataConnsRef = useRef<Map<string, DataConnection>>(new Map());
  const playbackSlotsRef = useRef<Map<string, PeerPlaybackSlot>>(new Map());
  const friendVadFramesRef = useRef<Map<string, number>>(new Map());
  const meshFallbackTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const micTickIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSpeechTsRef = useRef<number>(0);

  const isMutedRef = useRef(isMuted);
  const isDeafenedRef = useRef(isDeafened);
  const voiceInputModeRef = useRef(voiceInputMode);
  const pttKeyConfigRef = useRef(pttKeyConfig);
  const isPttPressedRef = useRef(isPttPressed);
  const vadThresholdRef = useRef(vadThreshold);
  const currentUserRef = useRef(currentUser);
  const isHostRef = useRef(isHost);
  const activeRoomCodeRef = useRef(activeRoomCode);
  const activeRoomNameRef = useRef(activeRoomName);
  const connectionAttemptSeqRef = useRef(0);
  const selectedOutputIdRef = useRef(selectedOutputId);
  const peerVolumesRef = useRef(peerVolumes);
  const peerLocalMutesRef = useRef(peerLocalMutes);
  const micMonitorRef = useRef(micMonitorEnabled);

  const joinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const guestRetryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const peerHeartbeatIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const statsIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const joinRequestIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const handshakeReceivedRef = useRef(false);
  const iceFailedRef = useRef(false);
  const pendingUsersRef = useRef<Map<string, Friend>>(new Map());
  const approvedPeersRef = useRef<Set<string>>(new Set());
  const targetHostRef = useRef('');
  const joinStageRef = useRef<'idle' | 'connecting' | 'waiting_approval' | 'in_room'>('idle');
  const callHostRef = useRef<(() => void) | null>(null);

  useEffect(() => { isMutedRef.current = isMuted; }, [isMuted]);
  useEffect(() => { isDeafenedRef.current = isDeafened; }, [isDeafened]);
  useEffect(() => {
    voiceInputModeRef.current = voiceInputMode;
    localStorage.setItem(STORAGE_KEYS.voiceInputMode, voiceInputMode);
  }, [voiceInputMode]);
  useEffect(() => {
    pttKeyConfigRef.current = pttKeyConfig;
    localStorage.setItem(STORAGE_KEYS.pttConfig, JSON.stringify(pttKeyConfig));
  }, [pttKeyConfig]);
  useEffect(() => {
    vadThresholdRef.current = vadThreshold;
    localStorage.setItem(STORAGE_KEYS.vadThreshold, String(vadThreshold));
  }, [vadThreshold]);
  useEffect(() => { currentUserRef.current = currentUser; }, [currentUser]);
  useEffect(() => { isHostRef.current = isHost; }, [isHost]);
  useEffect(() => { activeRoomCodeRef.current = activeRoomCode; }, [activeRoomCode]);
  useEffect(() => { activeRoomNameRef.current = activeRoomName; }, [activeRoomName]);
  useEffect(() => {
    selectedOutputIdRef.current = selectedOutputId;
    localStorage.setItem(STORAGE_KEYS.outputDevice, selectedOutputId);
  }, [selectedOutputId]);
  useEffect(() => { peerVolumesRef.current = peerVolumes; }, [peerVolumes]);
  useEffect(() => { peerLocalMutesRef.current = peerLocalMutes; }, [peerLocalMutes]);
  useEffect(() => {
    micMonitorRef.current = micMonitorEnabled;
    micPipelineRef.current?.setMonitorEnabled(micMonitorEnabled);
  }, [micMonitorEnabled]);

  // Persist audio filter prefs
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.noiseMode, noiseMode); }, [noiseMode]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.echoCancel, String(echoCancellation)); }, [echoCancellation]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.autoGain, String(autoGainControl)); }, [autoGainControl]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.highPass, String(highPassFilter)); }, [highPassFilter]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.antiClip, String(antiClipLimiter)); }, [antiClipLimiter]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.inputDevice, selectedInputId); }, [selectedInputId]);

  const saveTurnConfig = (next: TurnServerConfig) => {
    setTurnConfig(next);
    localStorage.setItem(STORAGE_KEYS.turnConfig, JSON.stringify(next));
  };

  const recordRecentRoom = useCallback((code: string, wasHost: boolean, name?: string) => {
    setRecentRooms((prev) => {
      const existing = prev.find((r) => r.code === code);
      const resolvedName =
        name !== undefined ? name.trim() || undefined : existing?.name;
      const filtered = prev.filter((r) => r.code !== code);
      const next: RecentRoom[] = [
        { code, name: resolvedName, lastJoinedAt: Date.now(), wasHost },
        ...filtered,
      ].slice(0, 8);
      localStorage.setItem(STORAGE_KEYS.recentRooms, JSON.stringify(next));
      return next;
    });
  }, []);

  const removeRecentRoom = useCallback((code: string) => {
    setRecentRooms((prev) => {
      const next = prev.filter((r) => r.code !== code);
      localStorage.setItem(STORAGE_KEYS.recentRooms, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearRecentRooms = useCallback(() => {
    setRecentRooms([]);
    localStorage.setItem(STORAGE_KEYS.recentRooms, JSON.stringify([]));
  }, []);

  const renameRecentRoom = useCallback((code: string, newName: string) => {
    const cleaned = newName.trim() || undefined;
    setRecentRooms((prev) => {
      const next = prev.map((r) => (r.code === code ? { ...r, name: cleaned } : r));
      localStorage.setItem(STORAGE_KEYS.recentRooms, JSON.stringify(next));
      return next;
    });
  }, []);

  const renameActiveRoom = useCallback(
    (newName: string) => {
      const cleaned = newName.trim();
      setActiveRoomName(cleaned);
      activeRoomNameRef.current = cleaned;
      if (activeRoomCodeRef.current) {
        recordRecentRoom(activeRoomCodeRef.current, isHostRef.current, cleaned);
      }
      if (isHostRef.current) {
        dataConnsRef.current.forEach((conn) => {
          if (conn.open) {
            try {
              conn.send({ type: 'room_renamed', roomName: cleaned });
            } catch {}
          }
        });
      }
    },
    [recordRecentRoom]
  );

  const pushSystemMessage = useCallback(
    (content: string) => {
      if (!onReceiveMessage) return;
      onReceiveMessage({
        id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        senderId: 'system',
        senderName: APP_CONFIG.name,
        senderAvatar: '',
        content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true,
      });
    },
    [onReceiveMessage]
  );

  const buildIceConfig = useCallback(() => {
    const iceServers: RTCIceServer[] = [];
    if (turnConfig.enabled && turnConfig.urls.trim()) {
      iceServers.push({
        urls: turnConfig.urls
          .split(',')
          .map((u) => u.trim())
          .filter(Boolean),
        username: turnConfig.username.trim() || undefined,
        credential: turnConfig.credential || undefined,
      });
    }
    iceServers.push(...DEFAULT_ICE_SERVERS);
    return {
      ...getPeerServerOptions(),
      debug: 1,
      pingInterval: 4000,
      config: {
        iceServers,
        iceCandidatePoolSize: 10,
        iceTransportPolicy: 'all' as RTCIceTransportPolicy,
      },
    };
  }, [turnConfig]);

  // Enumerate audio input/output devices
  const refreshDevices = useCallback(async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices
        .filter((d) => d.kind === 'audioinput')
        .map((d, idx) => ({ deviceId: d.deviceId, label: d.label || `Microphone ${idx + 1}` }));
      const outputs = devices
        .filter((d) => d.kind === 'audiooutput')
        .map((d, idx) => ({ deviceId: d.deviceId, label: d.label || `Speaker / Headphones ${idx + 1}` }));
      setInputDevices(inputs);
      setOutputDevices(outputs);
    } catch (e) {
      console.warn('Could not enumerate audio devices:', e);
    }
  }, []);

  useEffect(() => {
    refreshDevices();
    const onDeviceChange = () => refreshDevices();
    navigator.mediaDevices?.addEventListener?.('devicechange', onDeviceChange);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange', onDeviceChange);
  }, [refreshDevices]);

  const ensureAudioContext = useCallback(() => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      audioContextRef.current = createAudioContextSafe();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume().catch(() => {});
    }
    return audioContextRef.current;
  }, []);

  const getOutgoingAudioStream = useCallback(() => {
    const micStream = micPipelineRef.current?.processedStream;
    if (micStream && micStream.getAudioTracks().some((t) => t.readyState === 'live')) {
      return micStream;
    }
    if (
      !silentFallbackRef.current ||
      !silentFallbackRef.current.stream.getAudioTracks().some((t) => t.readyState === 'live')
    ) {
      silentFallbackRef.current?.destroy();
      const ctx = ensureAudioContext();
      silentFallbackRef.current = createSilentAudioStream(ctx);
    }
    return silentFallbackRef.current.stream;
  }, [ensureAudioContext]);

  // Apply volume (0-200%) and output device to a peer playback slot
  const applySlotAudioState = useCallback(
    (peerId: string, slot: PeerPlaybackSlot) => {
      const locallyMuted = !!peerLocalMutesRef.current[peerId];
      const muted = locallyMuted || isDeafenedRef.current;
      const vol = peerVolumesRef.current[peerId] ?? 100;

      if (vol <= 100 || muted) {
        // Direct playback path (zero extra CPU)
        if (slot.boostAudio) {
          slot.boostAudio.muted = true;
        }
        if (slot.boostGain) {
          slot.boostGain.gain.value = 0;
        }
        slot.rawAudio.muted = muted;
        slot.rawAudio.volume = muted ? 0 : Math.max(0, Math.min(1, vol / 100));
        if (selectedOutputIdRef.current !== 'default' && 'setSinkId' in slot.rawAudio) {
          (slot.rawAudio as HTMLAudioElement & { setSinkId: (id: string) => Promise<void> })
            .setSinkId(selectedOutputIdRef.current)
            .catch(() => {});
        }
      } else {
        // Boost >100% path with DynamicsCompressor limiter to prevent crackling
        slot.rawAudio.muted = true;
        const ctx = ensureAudioContext();
        if (!slot.boostAudio && ctx.state !== 'closed') {
          try {
            const source = ctx.createMediaStreamSource(slot.rawStream);
            const gain = ctx.createGain();
            const limiter = ctx.createDynamicsCompressor();
            limiter.threshold.value = -2;
            limiter.knee.value = 6;
            limiter.ratio.value = 12;
            limiter.attack.value = 0.002;
            limiter.release.value = 0.1;

            const dest = ctx.createMediaStreamDestination();
            source.connect(gain);
            gain.connect(limiter);
            limiter.connect(dest);

            const boostAudio = new Audio();
            boostAudio.autoplay = true;
            boostAudio.srcObject = dest.stream;
            boostAudio.play().catch(() => {});

            slot.boostSource = source;
            slot.boostGain = gain;
            slot.boostLimiter = limiter;
            slot.boostDest = dest;
            slot.boostAudio = boostAudio;
          } catch (err) {
            console.warn('Could not create boost audio graph:', err);
          }
        }
        if (slot.boostGain) {
          slot.boostGain.gain.value = vol / 100;
        }
        if (slot.boostAudio) {
          slot.boostAudio.muted = false;
          slot.boostAudio.volume = 1;
          if (selectedOutputIdRef.current !== 'default' && 'setSinkId' in slot.boostAudio) {
            (slot.boostAudio as HTMLAudioElement & { setSinkId: (id: string) => Promise<void> })
              .setSinkId(selectedOutputIdRef.current)
              .catch(() => {});
          }
        }
      }
    },
    [ensureAudioContext]
  );

  // Sync deafen state across all active playback slots
  useEffect(() => {
    playbackSlotsRef.current.forEach((slot, peerId) => {
      applySlotAudioState(peerId, slot);
    });
    dataConnsRef.current.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send({ type: 'status_sync', isMuted: isMutedRef.current, isDeafened });
        } catch {}
      }
    });
  }, [isDeafened, applySlotAudioState]);

  const changeOutputDevice = useCallback(
    (deviceId: string) => {
      setSelectedOutputId(deviceId);
      selectedOutputIdRef.current = deviceId;
      playbackSlotsRef.current.forEach((slot, peerId) => {
        applySlotAudioState(peerId, slot);
      });
    },
    [applySlotAudioState]
  );

  const setPeerVolume = useCallback(
    (peerId: string, volume: number) => {
      const clamped = Math.max(0, Math.min(200, volume));
      setPeerVolumes((prev) => {
        const updated = { ...prev, [peerId]: clamped };
        peerVolumesRef.current = updated;
        localStorage.setItem(STORAGE_KEYS.peerVolumes, JSON.stringify(updated));
        return updated;
      });
      const slot = playbackSlotsRef.current.get(peerId);
      if (slot) applySlotAudioState(peerId, slot);
    },
    [applySlotAudioState]
  );

  const toggleLocalMutePeer = useCallback(
    (peerId: string) => {
      setPeerLocalMutes((prev) => {
        const updated = { ...prev, [peerId]: !prev[peerId] };
        peerLocalMutesRef.current = updated;
        localStorage.setItem(STORAGE_KEYS.peerMutes, JSON.stringify(updated));
        const slot = playbackSlotsRef.current.get(peerId);
        if (slot) applySlotAudioState(peerId, slot);
        return updated;
      });
    },
    [applySlotAudioState]
  );

  // Sync PTT / track enabled state when input mode or mute changes
  const syncTransmissionTrack = useCallback(() => {
    const stream = micPipelineRef.current?.processedStream;
    if (!stream) return;
    const allowByMode =
      voiceInputModeRef.current === 'vad' || isPttPressedRef.current;
    const shouldTransmit = !isMutedRef.current && allowByMode;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = shouldTransmit;
    });
    if (!shouldTransmit) {
      micPipelineRef.current?.setGateOpen(false);
    }
  }, []);

  useEffect(() => {
    syncTransmissionTrack();
    dataConnsRef.current.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send({ type: 'status_sync', isMuted, isDeafened: isDeafenedRef.current });
        } catch {}
      }
    });
  }, [isMuted, voiceInputMode, syncTransmissionTrack]);

  // Global Push-to-Talk keyboard listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (voiceInputModeRef.current !== 'ptt') return;
      if (e.code !== pttKeyConfigRef.current.code) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        const isModifier =
          ['Control', 'Alt', 'Shift', 'CapsLock', 'Meta'].some((k) => e.code.includes(k)) ||
          e.code.startsWith('F');
        if (!isModifier) return;
      }

      if (e.repeat) return;
      isPttPressedRef.current = true;
      setIsPttPressed(true);
      syncTransmissionTrack();
      micPipelineRef.current?.setGateOpen(!isMutedRef.current);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (voiceInputModeRef.current !== 'ptt') return;
      if (e.code !== pttKeyConfigRef.current.code) return;
      isPttPressedRef.current = false;
      setIsPttPressed(false);
      syncTransmissionTrack();
    };

    const handleBlur = () => {
      if (voiceInputModeRef.current === 'ptt' && isPttPressedRef.current) {
        isPttPressedRef.current = false;
        setIsPttPressed(false);
        syncTransmissionTrack();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [syncTransmissionTrack]);

  // Initialize / rebuild studio microphone pipeline
  const initLocalAudio = useCallback(async () => {
    const initSeq = ++pipelineInitSeqRef.current;
    ensureAudioContext();
    try {
      if (micTickIntervalRef.current) {
        clearInterval(micTickIntervalRef.current);
        micTickIntervalRef.current = null;
      }
      if (micPipelineRef.current) {
        micPipelineRef.current.destroy();
        micPipelineRef.current = null;
      }

      const handle = await createMicPipeline(audioContextRef.current, {
        inputDeviceId: selectedInputId,
        noiseMode,
        echoCancellation,
        autoGainControl,
        highPassFilter,
        antiClipLimiter,
        monitorEnabled: micMonitorRef.current,
      });

      if (initSeq !== pipelineInitSeqRef.current) {
        handle.destroy();
        return null;
      }

      audioContextRef.current = handle.audioContext;
      micPipelineRef.current = handle;
      setActiveNoiseEngine(handle.activeMode);

      // Update tracks on all live WebRTC calls seamlessly (including upgrading silent listen-only streams)
      const newTrack = handle.processedStream.getAudioTracks()[0];
      if (newTrack) {
        callsRef.current.forEach((call) => {
          const senders = call.peerConnection?.getSenders?.();
          const audioSender = senders?.find((s) => s.track?.kind === 'audio');
          if (audioSender) {
            audioSender.replaceTrack(newTrack).catch(() => {});
          }
        });
      }

      syncTransmissionTrack();

      // Background-resilient VAD + smooth noise gate loop (~33Hz even when window is minimized/in-game)
      const dataArray = new Uint8Array(handle.analyser.frequencyBinCount);
      let lastLevel = 0;
      let lastSpeaking = false;
      let lastLevelUpdate = 0;

      const tickAudio = () => {
        const pipe = micPipelineRef.current;
        if (!pipe) return;

        if (!isMutedRef.current) {
          pipe.analyser.getByteFrequencyData(dataArray);
          const level = computeSpeechLevel(dataArray);

          const now = performance.now();
          if (now - lastLevelUpdate > 75 || Math.abs(level - lastLevel) > 7) {
            setAudioLevel(level);
            lastLevel = level;
            lastLevelUpdate = now;
          }

          if (voiceInputModeRef.current === 'ptt') {
            const pttOpen = isPttPressedRef.current;
            pipe.setGateOpen(pttOpen);
            const speaking = pttOpen && level > 4;
            if (speaking !== lastSpeaking) {
              setIsSpeaking(speaking);
              lastSpeaking = speaking;
            }
          } else {
            const threshold = vadThresholdRef.current;
            if (threshold <= 0) {
              pipe.setGateOpen(true);
              const speaking = level > 4;
              if (speaking !== lastSpeaking) {
                setIsSpeaking(speaking);
                lastSpeaking = speaking;
              }
            } else {
              if (level >= threshold) {
                lastSpeechTsRef.current = now;
              }
              // Keep gate open 380ms after speech ends so trailing syllables never clip
              const gateOpen = now - lastSpeechTsRef.current < 380;
              pipe.setGateOpen(gateOpen);
              const speaking = gateOpen && level > Math.max(4, threshold * 0.6);
              if (speaking !== lastSpeaking) {
                setIsSpeaking(speaking);
                lastSpeaking = speaking;
              }
            }
          }
        } else {
          pipe.setGateOpen(false);
          if (lastLevel !== 0) {
            setAudioLevel(0);
            lastLevel = 0;
          }
          if (lastSpeaking !== false) {
            setIsSpeaking(false);
            lastSpeaking = false;
          }
        }
      };

      tickAudio();
      micTickIntervalRef.current = setInterval(tickAudio, 30);

      refreshDevices();
      return handle.processedStream;
    } catch (err) {
      if (initSeq !== pipelineInitSeqRef.current) return null;
      const errName = (err as { name?: string })?.name || '';
      console.warn('Microphone access failed:', errName, err);
      if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setRoomNotification('Không tìm thấy micro trên máy. Bạn vẫn có thể nghe bạn bè và nhắn tin.');
      } else {
        setRoomNotification(t('app.micError'));
      }
      return null;
    }
  }, [
    ensureAudioContext,
    selectedInputId,
    noiseMode,
    echoCancellation,
    autoGainControl,
    highPassFilter,
    antiClipLimiter,
    refreshDevices,
    syncTransmissionTrack,
    t,
  ]);

  // Only re-initialize mic automatically if mic pipeline is already active (inside a call or mic check)
  useEffect(() => {
    if (micPipelineRef.current) {
      initLocalAudio();
    }
  }, [initLocalAudio]);

  // Clean up one peer
  const cleanupPeer = useCallback(
    (peerId: string, announce = false) => {
      const frameId = friendVadFramesRef.current.get(peerId);
      if (frameId !== undefined) {
        cancelAnimationFrame(frameId);
        friendVadFramesRef.current.delete(peerId);
      }

      const slot = playbackSlotsRef.current.get(peerId);
      if (slot) {
        try {
          slot.rawAudio.srcObject = null;
          if (slot.boostAudio) slot.boostAudio.srcObject = null;
          slot.boostSource?.disconnect();
          slot.boostGain?.disconnect();
          slot.boostLimiter?.disconnect();
          slot.boostDest?.disconnect();
        } catch {}
        playbackSlotsRef.current.delete(peerId);
      }

      callsRef.current.delete(peerId);
      dataConnsRef.current.delete(peerId);

      setConnectedPeers((prev) => {
        const leaving = prev.find((p) => p.id === peerId);
        if (announce && leaving) {
          pushSystemMessage(t('chat.leftNotice', { name: leaving.name }));
        }
        return prev.filter((p) => p.id !== peerId);
      });
    },
    [pushSystemMessage, t]
  );

  // Play incoming peer voice stream cleanly & track speaking state
  const handleIncomingStream = useCallback(
    (peerId: string, remoteStream: MediaStream) => {
      const ctx = ensureAudioContext();
      let slot = playbackSlotsRef.current.get(peerId);
      if (!slot) {
        const rawAudio = new Audio();
        rawAudio.autoplay = true;
        slot = { rawStream: remoteStream, rawAudio };
        playbackSlotsRef.current.set(peerId, slot);
      } else {
        slot.rawStream = remoteStream;
      }

      const tryPlay = () => {
        slot?.rawAudio.play().catch(() => {});
      };
      slot.rawAudio.onloadedmetadata = tryPlay;
      slot.rawAudio.srcObject = remoteStream;
      tryPlay();
      applySlotAudioState(peerId, slot);

      if (ctx && ctx.state !== 'closed') {
        try {
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.4;
          const source = ctx.createMediaStreamSource(remoteStream);
          source.connect(analyser);

          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          let friendSpeaking = false;

          const oldFrame = friendVadFramesRef.current.get(peerId);
          if (oldFrame !== undefined) cancelAnimationFrame(oldFrame);

          const pollFriendVad = () => {
            if (!playbackSlotsRef.current.has(peerId)) return;
            analyser.getByteFrequencyData(dataArr);
            const speaking = computeSpeechLevel(dataArr) > 10;
            if (speaking !== friendSpeaking) {
              friendSpeaking = speaking;
              setConnectedPeers((prev) =>
                prev.map((p) => (p.id === peerId ? { ...p, isSpeaking: speaking } : p))
              );
            }
            const nextId = requestAnimationFrame(pollFriendVad);
            friendVadFramesRef.current.set(peerId, nextId);
          };
          const firstId = requestAnimationFrame(pollFriendVad);
          friendVadFramesRef.current.set(peerId, firstId);
        } catch (err) {
          console.warn('Friend VAD monitor error:', err);
        }
      }
    },
    [applySlotAudioState, ensureAudioContext]
  );

  const attachIceRecovery = useCallback(
    (peerConnOwner: DataConnection | MediaConnection, onIceFailed?: () => void) => {
      let disconnectTimer: ReturnType<typeof setTimeout> | null = null;
      const clearTimer = () => {
        if (disconnectTimer) {
          clearTimeout(disconnectTimer);
          disconnectTimer = null;
        }
      };

      const handleIceState = (state: RTCIceConnectionState) => {
        const pc = (peerConnOwner as unknown as { peerConnection?: RTCPeerConnection }).peerConnection;
        if (state === 'connected' || state === 'completed') {
          clearTimer();
          return;
        }
        if (state === 'failed') {
          clearTimer();
          onIceFailed?.();
          try {
            pc?.restartIce?.();
          } catch {}
          return;
        }
        if (state === 'disconnected' && !disconnectTimer) {
          disconnectTimer = setTimeout(() => {
            disconnectTimer = null;
            const currentPc = (peerConnOwner as unknown as { peerConnection?: RTCPeerConnection })
              .peerConnection;
            if (
              currentPc &&
              (currentPc.iceConnectionState === 'disconnected' ||
                currentPc.iceConnectionState === 'failed')
            ) {
              try {
                currentPc.restartIce?.();
              } catch {}
            }
          }, 2500);
        }
      };

      const pc = (peerConnOwner as unknown as { peerConnection?: RTCPeerConnection }).peerConnection;
      if (pc) {
        pc.oniceconnectionstatechange = () => handleIceState(pc.iceConnectionState);
      }
      const eventEmitter = peerConnOwner as unknown as {
        on?: (event: string, cb: (arg?: unknown) => void) => void;
      };
      eventEmitter.on?.('iceStateChanged', (state) => {
        if (typeof state === 'string') {
          handleIceState(state as RTCIceConnectionState);
        }
      });
      eventEmitter.on?.('close', clearTimer);
    },
    []
  );

  const attachCallListeners = useCallback(
    (peerId: string, call: MediaConnection) => {
      callsRef.current.set(peerId, call);
      attachIceRecovery(call);
      call.on('stream', (remoteStream) => {
        handleIncomingStream(peerId, remoteStream);
      });
      call.on('close', () => {
        if (callsRef.current.get(peerId) === call) {
          callsRef.current.delete(peerId);
        }
      });
      call.on('error', (err) => {
        console.warn('Voice call error with peer', peerId, err);
      });
    },
    [attachIceRecovery, handleIncomingStream]
  );

  // Leave, end room, or cancel pending connection immediately
  const leaveOrEndRoom = useCallback(() => {
    connectionAttemptSeqRef.current += 1;
    // Clear refs BEFORE closing sockets so own close handler never triggers spurious hostDisconnected alerts
    activeRoomCodeRef.current = '';
    targetHostRef.current = '';

    if (isHostRef.current) {
      dataConnsRef.current.forEach((conn) => {
        if (conn.open) {
          try { conn.send({ type: 'room_closed' }); } catch {}
        }
      });
    } else {
      dataConnsRef.current.forEach((conn) => {
        if (conn.open) {
          try { conn.send({ type: 'user_left' }); } catch {}
        }
      });
    }

    friendVadFramesRef.current.forEach((id) => cancelAnimationFrame(id));
    friendVadFramesRef.current.clear();

    playbackSlotsRef.current.forEach((slot) => {
      try {
        slot.rawAudio.srcObject = null;
        if (slot.boostAudio) slot.boostAudio.srcObject = null;
        slot.boostSource?.disconnect();
        slot.boostGain?.disconnect();
        slot.boostLimiter?.disconnect();
        slot.boostDest?.disconnect();
      } catch {}
    });
    playbackSlotsRef.current.clear();

    callsRef.current.forEach((c) => c.close());
    callsRef.current.clear();
    dataConnsRef.current.forEach((c) => c.close());
    dataConnsRef.current.clear();

    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }

    if (joinTimeoutRef.current) { clearTimeout(joinTimeoutRef.current); joinTimeoutRef.current = null; }
    if (guestRetryTimeoutRef.current) { clearTimeout(guestRetryTimeoutRef.current); guestRetryTimeoutRef.current = null; }
    if (peerHeartbeatIntervalRef.current) { clearInterval(peerHeartbeatIntervalRef.current); peerHeartbeatIntervalRef.current = null; }
    if (statsIntervalRef.current) { clearInterval(statsIntervalRef.current); statsIntervalRef.current = null; }
    if (joinRequestIntervalRef.current) { clearInterval(joinRequestIntervalRef.current); joinRequestIntervalRef.current = null; }
    meshFallbackTimeoutsRef.current.forEach((id) => clearTimeout(id));
    meshFallbackTimeoutsRef.current = [];
    silentFallbackRef.current?.destroy();
    silentFallbackRef.current = null;

    handshakeReceivedRef.current = false;
    iceFailedRef.current = false;
    joinStageRef.current = 'idle';
    callHostRef.current = null;
    approvedPeersRef.current.clear();
    pendingUsersRef.current.clear();
    setPendingJoinRequests([]);

    setInRoom(false);
    setIsHost(false);
    setActiveRoomCode('');
    setActiveRoomName('');
    activeRoomNameRef.current = '';
    setConnectedPeers([]);
    setIsConnected(false);
    setIsConnecting(false);
    setConnectionStatus(t('app.statusIdle'));
  }, [t]);

  // Setup DataConnection protocol
  const setupDataConnection = useCallback(
    (conn: DataConnection) => {
      dataConnsRef.current.set(conn.peer, conn);

      const sendHandshake = () => {
        if (isHostRef.current) return;

        if (conn.peer === targetHostRef.current && joinStageRef.current !== 'in_room') {
          joinStageRef.current = 'waiting_approval';
          setConnectionStatus(t('app.statusWaitingApproval'));

          const sendRequest = () => {
            try {
              if (conn.open && joinStageRef.current === 'waiting_approval') {
                conn.send({
                  type: 'join_request',
                  user: {
                    ...currentUserRef.current,
                    isMuted: isMutedRef.current,
                    isDeafened: isDeafenedRef.current,
                  },
                });
              }
            } catch {}
          };
          sendRequest();
          if (joinRequestIntervalRef.current) clearInterval(joinRequestIntervalRef.current);
          joinRequestIntervalRef.current = setInterval(sendRequest, 2000);

          if (joinTimeoutRef.current) clearTimeout(joinTimeoutRef.current);
          joinTimeoutRef.current = setTimeout(() => {
            if (joinStageRef.current === 'waiting_approval') {
              setRoomNotification(t('app.approvalTimeout'));
              leaveOrEndRoom();
            }
          }, 90000);
          return;
        }

        // Guest <-> Guest mesh handshake
        try {
          if (conn.open) {
            conn.send({
              type: 'profile_handshake',
              user: {
                ...currentUserRef.current,
                isHost: false,
                isMuted: isMutedRef.current,
                isDeafened: isDeafenedRef.current,
              },
            });
          }
        } catch {}
      };

      attachIceRecovery(conn, () => {
        if (conn.peer === targetHostRef.current && joinStageRef.current !== 'in_room') {
          iceFailedRef.current = true;
        }
      });

      if (conn.open) sendHandshake();
      else conn.on('open', sendHandshake);

      conn.on('data', (data: unknown) => {
        const payload = data as {
          type: string;
          user?: Friend;
          message?: Message;
          peers?: string[];
          roomName?: string;
          isMuted?: boolean;
          isDeafened?: boolean;
        };

        const initiateMeshPeer = (otherId: string) => {
          const p = peerRef.current;
          if (!p || p.destroyed || otherId === p.id) return;
          if (!dataConnsRef.current.has(otherId)) {
            const otherConn = p.connect(otherId, { reliable: true });
            setupDataConnection(otherConn);
          }
          if (!callsRef.current.has(otherId)) {
            const stream = getOutgoingAudioStream();
            const call = p.call(otherId, stream, {
              sdpTransform: optimizeOpusSdp,
            });
            attachCallListeners(otherId, call);
          }
        };

        const connectToMeshPeers = (peerIds: string[]) => {
          const myId = peerRef.current?.id;
          if (!myId) return;
          peerIds.forEach((otherId) => {
            if (!otherId || otherId === myId) return;
            // Deterministic tie-breaker avoids dual-call glare when 3+ peers connect simultaneously
            if (myId > otherId) {
              initiateMeshPeer(otherId);
            } else {
              const fallbackTimer = setTimeout(() => {
                if (joinStageRef.current === 'in_room' || isHostRef.current) {
                  initiateMeshPeer(otherId);
                }
              }, 3000);
              meshFallbackTimeoutsRef.current.push(fallbackTimer);
            }
          });
        };

        if (payload.type === 'join_request' && payload.user) {
          if (!isHostRef.current) return;
          const remoteUser: Friend = { ...payload.user, id: conn.peer };
          pendingUsersRef.current.set(conn.peer, remoteUser);

          // Auto-approve immediately if room does not require manual approval
          if (approvedPeersRef.current.has(conn.peer) || !requireApprovalRef.current) {
            const isNewPeer = !approvedPeersRef.current.has(conn.peer);
            approvedPeersRef.current.add(conn.peer);
            const otherPeers = Array.from(approvedPeersRef.current).filter((id) => id !== conn.peer);
            try {
              conn.send({
                type: 'join_accepted',
                roomName: activeRoomNameRef.current || undefined,
                user: {
                  ...currentUserRef.current,
                  isHost: true,
                  isMuted: isMutedRef.current,
                  isDeafened: isDeafenedRef.current,
                },
                peers: otherPeers,
              });
            } catch {}

            if (isNewPeer) {
              dataConnsRef.current.forEach((c, id) => {
                if (id !== conn.peer && approvedPeersRef.current.has(id) && c.open) {
                  try { c.send({ type: 'mesh_peers', peers: [conn.peer] }); } catch {}
                }
              });
              setConnectedPeers((prev) => {
                if (prev.some((p) => p.id === conn.peer)) return prev;
                pushSystemMessage(t('chat.joinedNotice', { name: remoteUser.name }));
                return [...prev, remoteUser];
              });
            }
            return;
          }

          setPendingJoinRequests((prev) =>
            prev.some((r) => r.peerId === conn.peer) ? prev : [...prev, { peerId: conn.peer, user: remoteUser }]
          );
        } else if (payload.type === 'join_accepted' && payload.user) {
          if (isHostRef.current || conn.peer !== targetHostRef.current) return;
          if (joinStageRef.current === 'in_room') return;

          joinStageRef.current = 'in_room';
          handshakeReceivedRef.current = true;
          if (joinRequestIntervalRef.current) { clearInterval(joinRequestIntervalRef.current); joinRequestIntervalRef.current = null; }
          if (joinTimeoutRef.current) { clearTimeout(joinTimeoutRef.current); joinTimeoutRef.current = null; }

          const hostUser: Friend = { ...payload.user, id: conn.peer };
          setConnectedPeers((prev) => {
            const exists = prev.find((p) => p.id === conn.peer);
            if (exists) return prev.map((p) => (p.id === conn.peer ? hostUser : p));
            return [...prev, hostUser];
          });
          const resolvedRoomName = payload.roomName?.trim() || activeRoomNameRef.current || '';
          setActiveRoomName(resolvedRoomName);
          activeRoomNameRef.current = resolvedRoomName;
          setInRoom(true);
          setIsConnected(true);
          setIsConnecting(false);
          setConnectionStatus(t('app.statusConnected', { code: activeRoomCodeRef.current }));
          recordRecentRoom(activeRoomCodeRef.current, false, resolvedRoomName || undefined);

          callHostRef.current?.();
          if (Array.isArray(payload.peers)) {
            connectToMeshPeers(payload.peers);
          }
        } else if (payload.type === 'join_rejected') {
          if (isHostRef.current || conn.peer !== targetHostRef.current) return;
          leaveOrEndRoom();
          setRoomNotification(t('app.joinRejected'));
        } else if (payload.type === 'profile_handshake' && payload.user) {
          if (isHostRef.current && !approvedPeersRef.current.has(conn.peer)) return;
          const remoteUser: Friend = { ...payload.user, id: conn.peer };
          setConnectedPeers((prev) => {
            const exists = prev.find((p) => p.id === conn.peer);
            if (exists) return prev.map((p) => (p.id === conn.peer ? remoteUser : p));
            pushSystemMessage(t('chat.joinedNotice', { name: remoteUser.name }));
            return [...prev, remoteUser];
          });
          try {
            conn.send({
              type: 'profile_handshake_ack',
              user: {
                ...currentUserRef.current,
                isHost: isHostRef.current,
                isMuted: isMutedRef.current,
                isDeafened: isDeafenedRef.current,
              },
            });
          } catch {}
        } else if (payload.type === 'profile_handshake_ack' && payload.user) {
          const remoteUser: Friend = { ...payload.user, id: conn.peer };
          setConnectedPeers((prev) => {
            const exists = prev.find((p) => p.id === conn.peer);
            if (exists) return prev.map((p) => (p.id === conn.peer ? remoteUser : p));
            pushSystemMessage(t('chat.joinedNotice', { name: remoteUser.name }));
            return [...prev, remoteUser];
          });
        } else if (payload.type === 'mesh_peers' && Array.isArray(payload.peers)) {
          connectToMeshPeers(payload.peers);
        } else if (payload.type === 'profile_update' && payload.user) {
          setConnectedPeers((prev) =>
            prev.map((p) => (p.id === conn.peer ? { ...p, ...payload.user!, id: conn.peer } : p))
          );
        } else if (payload.type === 'status_sync') {
          setConnectedPeers((prev) =>
            prev.map((p) =>
              p.id === conn.peer
                ? {
                    ...p,
                    isMuted: payload.isMuted ?? p.isMuted,
                    isDeafened: payload.isDeafened ?? p.isDeafened,
                  }
                : p
            )
          );
        } else if (payload.type === 'room_renamed') {
          const nextName = payload.roomName?.trim() || '';
          setActiveRoomName(nextName);
          activeRoomNameRef.current = nextName;
          if (activeRoomCodeRef.current) {
            recordRecentRoom(activeRoomCodeRef.current, isHostRef.current, nextName);
          }
          pushSystemMessage(
            nextName ? `Phòng đã được đổi tên thành "${nextName}"` : 'Phòng đã xóa tên tùy chỉnh'
          );
        } else if (payload.type === 'room_closed') {
          leaveOrEndRoom();
          setRoomNotification(t('app.roomClosedHost'));
        } else if (payload.type === 'kicked') {
          leaveOrEndRoom();
          setRoomNotification(t('app.kicked'));
        } else if (payload.type === 'force_mute') {
          setIsMuted(true);
          isMutedRef.current = true;
          syncTransmissionTrack();
          setRoomNotification(t('app.forceMute'));
        } else if (payload.type === 'user_left') {
          approvedPeersRef.current.delete(conn.peer);
          cleanupPeer(conn.peer, true);
        } else if (payload.type === 'chat_message' && payload.message) {
          onReceiveMessage?.(payload.message);
        }
      });

      conn.on('close', () => {
        // Ignore close events from stale/replaced connections (e.g. during guest retry attempts)
        if (dataConnsRef.current.get(conn.peer) !== conn) return;
        approvedPeersRef.current.delete(conn.peer);
        cleanupPeer(conn.peer, true);
        if (
          !isHostRef.current &&
          joinStageRef.current === 'in_room' &&
          activeRoomCodeRef.current &&
          conn.peer === `${APP_CONFIG.roomPrefix}${activeRoomCodeRef.current}`
        ) {
          leaveOrEndRoom();
          setRoomNotification(t('app.hostDisconnected'));
        }
      });

      conn.on('error', (err) => {
        console.warn('Data connection error:', conn.peer, err);
      });
    },
    [
      attachCallListeners,
      attachIceRecovery,
      cleanupPeer,
      getOutgoingAudioStream,
      leaveOrEndRoom,
      onReceiveMessage,
      pushSystemMessage,
      recordRecentRoom,
      syncTransmissionTrack,
      t,
    ]
  );

  const attachPeerListeners = useCallback(
    (peer: Peer) => {
      peer.on('call', (call) => {
        const stream = getOutgoingAudioStream();
        call.answer(stream, { sdpTransform: optimizeOpusSdp });
        attachCallListeners(call.peer, call);
      });

      peer.on('connection', (conn) => {
        setupDataConnection(conn);
      });
    },
    [attachCallListeners, getOutgoingAudioStream, setupDataConnection]
  );

  // Periodic WebRTC stats (real ping ms & packet loss) + signaling heartbeat
  const startMonitoringLoops = useCallback(() => {
    if (peerHeartbeatIntervalRef.current) clearInterval(peerHeartbeatIntervalRef.current);
    peerHeartbeatIntervalRef.current = setInterval(() => {
      const p = peerRef.current;
      if (!p || p.destroyed) return;
      if (p.disconnected) {
        try { p.reconnect(); } catch {}
      } else {
        try {
          (p as unknown as { socket?: { _sendHeartbeat?: () => void } }).socket?._sendHeartbeat?.();
        } catch {}
      }
    }, 4000);

    if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    statsIntervalRef.current = setInterval(async () => {
      const updates = new Map<string, { pingMs: number | null; packetLossPct: number | null }>();
      for (const [peerId, call] of callsRef.current.entries()) {
        const pc = (call as unknown as { peerConnection?: RTCPeerConnection }).peerConnection;
        if (!pc) continue;
        try {
          const stats = await pc.getStats();
          let pingMs: number | null = null;
          let lost = 0;
          let received = 0;
          stats.forEach((report) => {
            if (
              report.type === 'candidate-pair' &&
              report.state === 'succeeded' &&
              typeof report.currentRoundTripTime === 'number'
            ) {
              pingMs = Math.round(report.currentRoundTripTime * 1000);
            }
            if (report.type === 'inbound-rtp' && report.kind === 'audio') {
              lost += report.packetsLost || 0;
              received += report.packetsReceived || 0;
            }
          });
          const total = lost + received;
          const packetLossPct = total > 0 ? Math.round((lost / total) * 1000) / 10 : null;
          updates.set(peerId, { pingMs, packetLossPct });
        } catch {}
      }

      if (updates.size > 0) {
        setConnectedPeers((prev) =>
          prev.map((p) => {
            const u = updates.get(p.id);
            return u ? { ...p, pingMs: u.pingMs, packetLossPct: u.packetLossPct } : p;
          })
        );
      }
    }, 2500);
  }, []);

  // Create room (Host)
  const createRoom = async (customName?: string) => {
    if (isConnecting || inRoom) return '';
    const attemptSeq = ++connectionAttemptSeqRef.current;
    const cleanName = customName?.trim() || '';
    setIsConnecting(true);
    setConnectionStatus(t('app.statusCreating'));
    setRoomNotification(null);
    setActiveRoomName(cleanName);
    activeRoomNameRef.current = cleanName;
    await initLocalAudio();
    if (attemptSeq !== connectionAttemptSeqRef.current) return '';

    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }

    if (joinTimeoutRef.current) clearTimeout(joinTimeoutRef.current);
    joinTimeoutRef.current = setTimeout(() => {
      if (attemptSeq === connectionAttemptSeqRef.current && joinStageRef.current === 'idle') {
        setRoomNotification('Không kết nối được máy chủ tín hiệu. Vui lòng thử lại.');
        leaveOrEndRoom();
      }
    }, 20000);

    const code = generateRoomCode();
    const hostPeerId = `${APP_CONFIG.roomPrefix}${code}`;
    const peer = new Peer(hostPeerId, buildIceConfig());
    peerRef.current = peer;

    peer.on('open', (id) => {
      if (attemptSeq !== connectionAttemptSeqRef.current) return;
      if (joinTimeoutRef.current) { clearTimeout(joinTimeoutRef.current); joinTimeoutRef.current = null; }
      setMyPeerId(id);
      setActiveRoomCode(code);
      activeRoomCodeRef.current = code;
      setIsHost(true);
      setInRoom(true);
      setIsConnected(true);
      setIsConnecting(false);
      setConnectionStatus(t('app.statusConnected', { code }));
      recordRecentRoom(code, true, cleanName);
      startMonitoringLoops();
    });

    peer.on('disconnected', () => {
      if (peerRef.current && !peerRef.current.destroyed) {
        try { peerRef.current.reconnect(); } catch {}
      }
    });

    peer.on('error', (err) => {
      if (attemptSeq !== connectionAttemptSeqRef.current) return;
      const errType = (err as { type?: string })?.type;
      if (errType === 'unavailable-id') {
        setIsConnecting(false);
        createRoom(cleanName);
      } else if (errType === 'network' || errType === 'socket-closed' || errType === 'socket-error') {
        if (peerRef.current && !peerRef.current.destroyed) {
          try { peerRef.current.reconnect(); } catch {}
        }
      } else {
        setIsConnecting(false);
        setRoomNotification(err?.message || 'Connection error');
      }
    });

    attachPeerListeners(peer);
    return code;
  };

  // Join existing room (Guest)
  const joinFriendRoom = async (rawCode: string, knownName?: string) => {
    const cleanCode = rawCode.replace('#', '').trim().toUpperCase();
    if (!cleanCode || isConnecting || inRoom) return false;

    const attemptSeq = ++connectionAttemptSeqRef.current;
    const cleanKnownName = knownName?.trim() || '';
    setIsConnecting(true);
    setConnectionStatus(t('app.statusConnecting', { code: cleanCode }));
    setRoomNotification(null);
    setActiveRoomCode(cleanCode);
    activeRoomCodeRef.current = cleanCode;
    setActiveRoomName(cleanKnownName);
    activeRoomNameRef.current = cleanKnownName;
    handshakeReceivedRef.current = false;
    iceFailedRef.current = false;
    await initLocalAudio();
    if (attemptSeq !== connectionAttemptSeqRef.current) return false;

    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }

    let retryCount = 0;
    const MAX_RETRIES = 3;
    let approved = false;

    if (joinTimeoutRef.current) clearTimeout(joinTimeoutRef.current);
    joinTimeoutRef.current = setTimeout(() => {
      if (attemptSeq === connectionAttemptSeqRef.current && !handshakeReceivedRef.current && !approved) {
        setRoomNotification(
          iceFailedRef.current
            ? t('app.natBlocked', { code: cleanCode })
            : t('app.roomNotFound', { code: cleanCode })
        );
        leaveOrEndRoom();
      }
    }, 22000);

    const peer = new Peer(generateGuestId(), buildIceConfig());
    peerRef.current = peer;

    const targetHost = `${APP_CONFIG.roomPrefix}${cleanCode}`;
    targetHostRef.current = targetHost;

    const callHost = (stream: MediaStream) => {
      if (!callsRef.current.has(targetHost) && peerRef.current) {
        const call = peerRef.current.call(targetHost, stream, {
          sdpTransform: optimizeOpusSdp,
        });
        attachCallListeners(targetHost, call);
      }
    };

    callHostRef.current = () => {
      approved = true;
      callHost(getOutgoingAudioStream());
    };

    const attemptConnect = () => {
      if (
        attemptSeq !== connectionAttemptSeqRef.current ||
        approved ||
        !peerRef.current ||
        peerRef.current.destroyed
      ) {
        return;
      }
      retryCount++;
      setConnectionStatus(
        retryCount === 1
          ? t('app.statusConnecting', { code: cleanCode })
          : t('app.statusSearching', { code: cleanCode, attempt: retryCount, max: MAX_RETRIES })
      );
      try {
        dataConnsRef.current.get(targetHost)?.close();
        const conn = peerRef.current.connect(targetHost, { reliable: true });
        setupDataConnection(conn);
      } catch {}
    };

    peer.on('open', (myId) => {
      if (attemptSeq !== connectionAttemptSeqRef.current) return;
      setMyPeerId(myId);
      setIsHost(false);
      startMonitoringLoops();
      attemptConnect();
    });

    peer.on('disconnected', () => {
      if (peerRef.current && !peerRef.current.destroyed) {
        try { peerRef.current.reconnect(); } catch {}
      }
    });

    peer.on('error', (err) => {
      if (attemptSeq !== connectionAttemptSeqRef.current) return;
      const errType = (err as { type?: string })?.type;
      if (errType === 'peer-unavailable') {
        if (retryCount < MAX_RETRIES && !approved) {
          guestRetryTimeoutRef.current = setTimeout(() => {
            if (
              attemptSeq === connectionAttemptSeqRef.current &&
              !approved &&
              peerRef.current &&
              !peerRef.current.destroyed
            ) {
              attemptConnect();
            }
          }, 1800);
          return;
        }
        setRoomNotification(t('app.roomNotFound', { code: cleanCode }));
        leaveOrEndRoom();
        return;
      }

      if (errType === 'network' || errType === 'socket-closed' || errType === 'socket-error') {
        if (peerRef.current && !peerRef.current.destroyed) {
          try { peerRef.current.reconnect(); } catch {}
        }
        return;
      }

      setRoomNotification(err?.message || t('app.roomNotFound', { code: cleanCode }));
      leaveOrEndRoom();
    });

    attachPeerListeners(peer);
    return true;
  };

  const acceptJoinRequest = (peerId: string) => {
    if (!isHost) return;
    const req = pendingJoinRequests.find((r) => r.peerId === peerId);
    if (!req) return;

    approvedPeersRef.current.add(peerId);
    setPendingJoinRequests((prev) => prev.filter((r) => r.peerId !== peerId));

    const conn = dataConnsRef.current.get(peerId);
    if (conn && conn.open) {
      const otherPeers = Array.from(approvedPeersRef.current).filter((id) => id !== peerId);
      try {
        conn.send({
          type: 'join_accepted',
          roomName: activeRoomNameRef.current || undefined,
          user: {
            ...currentUserRef.current,
            isHost: true,
            isMuted: isMutedRef.current,
            isDeafened: isDeafenedRef.current,
          },
          peers: otherPeers,
        });
      } catch {}
    }

    dataConnsRef.current.forEach((c, id) => {
      if (id !== peerId && approvedPeersRef.current.has(id) && c.open) {
        try { c.send({ type: 'mesh_peers', peers: [peerId] }); } catch {}
      }
    });

    setConnectedPeers((prev) => {
      if (prev.some((p) => p.id === peerId)) return prev;
      pushSystemMessage(t('chat.joinedNotice', { name: req.user.name }));
      return [...prev, { ...req.user, id: peerId }];
    });
  };

  const rejectJoinRequest = (peerId: string) => {
    if (!isHost) return;
    setPendingJoinRequests((prev) => prev.filter((r) => r.peerId !== peerId));
    pendingUsersRef.current.delete(peerId);
    const conn = dataConnsRef.current.get(peerId);
    if (conn && conn.open) {
      try { conn.send({ type: 'join_rejected' }); } catch {}
      setTimeout(() => {
        conn.close();
        cleanupPeer(peerId);
      }, 400);
    } else {
      cleanupPeer(peerId);
    }
  };

  const kickPeer = (peerId: string) => {
    if (!isHost) return;
    const conn = dataConnsRef.current.get(peerId);
    if (conn && conn.open) {
      try { conn.send({ type: 'kicked' }); } catch {}
    }
    callsRef.current.get(peerId)?.close();
    conn?.close();
    approvedPeersRef.current.delete(peerId);
    cleanupPeer(peerId, true);
  };

  const remoteMutePeer = (peerId: string) => {
    if (!isHost) return;
    const conn = dataConnsRef.current.get(peerId);
    if (conn && conn.open) {
      try { conn.send({ type: 'force_mute' }); } catch {}
    }
    setConnectedPeers((prev) =>
      prev.map((p) => (p.id === peerId ? { ...p, isMutedByHost: true, isMuted: true } : p))
    );
  };

  const sendChatMessage = (content: string, imageUrl?: string) => {
    const msg: Message = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar,
      content,
      imageUrl,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    dataConnsRef.current.forEach((conn) => {
      if (conn.open) {
        try { conn.send({ type: 'chat_message', message: msg }); } catch {}
      }
    });

    return msg;
  };

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      syncTransmissionTrack();
      return next;
    });
  };

  const toggleDeafen = () => {
    setIsDeafened((prev) => {
      const next = !prev;
      isDeafenedRef.current = next;
      return next;
    });
  };

  const broadcastProfileUpdate = useCallback((updatedUser: Friend) => {
    dataConnsRef.current.forEach((conn) => {
      if (conn.open) {
        try { conn.send({ type: 'profile_update', user: updatedUser }); } catch {}
      }
    });
  }, []);

  // Global unmount cleanup
  useEffect(() => {
    return () => {
      if (micTickIntervalRef.current) clearInterval(micTickIntervalRef.current);
      if (peerHeartbeatIntervalRef.current) clearInterval(peerHeartbeatIntervalRef.current);
      if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
      if (joinTimeoutRef.current) clearTimeout(joinTimeoutRef.current);
      if (guestRetryTimeoutRef.current) clearTimeout(guestRetryTimeoutRef.current);
      if (joinRequestIntervalRef.current) clearInterval(joinRequestIntervalRef.current);
      meshFallbackTimeoutsRef.current.forEach((id) => clearTimeout(id));
      meshFallbackTimeoutsRef.current = [];
      friendVadFramesRef.current.forEach((id) => cancelAnimationFrame(id));
      silentFallbackRef.current?.destroy();
      micPipelineRef.current?.destroy();
      peerRef.current?.destroy();
    };
  }, []);

  const enrichedPeers = connectedPeers.map((p) => ({
    ...p,
    volume: peerVolumes[p.id] ?? 100,
    isLocallyMuted: !!peerLocalMutes[p.id],
  }));

  return {
    inRoom,
    isHost,
    myPeerId,
    activeRoomCode,
    activeRoomName,
    connectedPeers: enrichedPeers,
    isConnected,
    isConnecting,
    connectionStatus,
    roomNotification,
    clearRoomNotification: () => setRoomNotification(null),
    requireApproval,
    setRequireApproval,
    recentRooms,
    pendingJoinRequests,
    acceptJoinRequest,
    rejectJoinRequest,
    createRoom,
    joinFriendRoom,
    renameActiveRoom,
    renameRecentRoom,
    removeRecentRoom,
    clearRecentRooms,
    cancelConnecting: leaveOrEndRoom,
    leaveOrEndRoom,
    kickPeer,
    remoteMutePeer,
    sendChatMessage,
    broadcastProfileUpdate,

    // Audio states & controls
    isMuted,
    isDeafened,
    isSpeaking,
    audioLevel,
    toggleMute,
    toggleDeafen,
    micMonitorEnabled,
    setMicMonitorEnabled,
    activeNoiseEngine,
    startMicCheck: initLocalAudio,

    // Voice input & PTT
    voiceInputMode,
    setVoiceInputMode,
    pttKeyConfig,
    setPttKeyConfig,
    isPttPressed,

    // Per-peer volume
    setPeerVolume,
    toggleLocalMutePeer,

    // Devices & DSP
    inputDevices,
    outputDevices,
    selectedInputId,
    selectedOutputId,
    setSelectedInputId,
    changeOutputDevice,
    refreshDevices,
    noiseMode,
    setNoiseMode,
    echoCancellation,
    setEchoCancellation,
    autoGainControl,
    setAutoGainControl,
    highPassFilter,
    setHighPassFilter,
    antiClipLimiter,
    setAntiClipLimiter,
    vadThreshold,
    setVadThreshold,

    // Network TURN config
    turnConfig,
    saveTurnConfig,
  };
}
