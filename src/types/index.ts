export type NoiseSuppressionMode = 'gtcrn' | 'rnnoise' | 'webrtc' | 'off';

export type VoiceInputMode = 'vad' | 'ptt';

export interface PttKeyConfig {
  code: string;
  label: string;
}

export interface Friend {
  id: string;
  name: string;
  avatar: string;
  status: 'online' | 'busy' | 'offline';
  customStatus?: string;
  isSpeaking?: boolean;
  isHost?: boolean;
  isMuted?: boolean;
  isDeafened?: boolean;
  isMutedByHost?: boolean;
  isLocallyMuted?: boolean;
  volume?: number; // 0 to 200, default 100
  pingMs?: number | null;
  packetLossPct?: number | null;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  content: string;
  imageUrl?: string;
  timestamp: string;
  isSystem?: boolean;
}

export interface TurnServerConfig {
  enabled: boolean;
  urls: string;
  username: string;
  credential: string;
}

export interface RecentRoom {
  code: string;
  name?: string;
  lastJoinedAt: number;
  wasHost: boolean;
}

export interface AudioDevice {
  deviceId: string;
  label: string;
}

export interface AudioPipelineSettings {
  inputDeviceId: string;
  noiseMode: NoiseSuppressionMode;
  echoCancellation: boolean;
  autoGainControl: boolean;
  highPassFilter: boolean;
  antiClipLimiter: boolean;
  voiceInputMode: VoiceInputMode;
  vadThreshold: number; // 0 to 50
  isMuted: boolean;
  isPttPressed: boolean;
  micMonitorEnabled: boolean;
}
