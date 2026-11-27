export const APP_CONFIG = {
  name: 'Voxa',
  fullTitle: 'Voxa — Voice & Chat',
  taglineVi: 'Thoại rõ nét, lọc ồn AI, siêu nhẹ tài nguyên',
  taglineEn: 'Crystal Voice & Chat, AI Denoise, Ultra-Light',
  roomPrefix: 'voxa-rm-',
  guestPrefix: 'voxa-u-',
  storagePrefix: 'voxa_',
} as const;

export const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.nextcloud.com:443' },
  { urls: 'stun:global.stun.twilio.com:3478' },
];
