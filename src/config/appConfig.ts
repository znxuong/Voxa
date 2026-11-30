export const APP_CONFIG = {
  name: 'Voxa',
  fullTitle: 'Voxa — Voice & Chat',
  taglineVi: 'Thoại rõ nét, lọc ồn AI, siêu nhẹ tài nguyên',
  taglineEn: 'Crystal Voice & Chat, AI Denoise, Ultra-Light',
  roomPrefix: 'voxa-rm-',
  guestPrefix: 'voxa-u-',
  storagePrefix: 'voxa_',
} as const;

const DEFAULT_TURN_URLS = [
  'turn:global.relay.metered.ca:80',
  'turn:global.relay.metered.ca:80?transport=tcp',
  'turn:global.relay.metered.ca:443',
  'turns:global.relay.metered.ca:443?transport=tcp',
];

function getBuiltInTurnServers(): RTCIceServer[] {
  const username = import.meta.env.VITE_TURN_USERNAME?.trim();
  const credential = import.meta.env.VITE_TURN_CREDENTIAL?.trim();
  if (!username || !credential) return [];
  const rawUrls = import.meta.env.VITE_TURN_URLS?.trim();
  const urls = rawUrls
    ? rawUrls
        .split(',')
        .map((u: string) => u.trim())
        .filter(Boolean)
    : DEFAULT_TURN_URLS;
  return urls.map((url: string) => ({
    urls: url,
    username,
    credential,
  }));
}

export const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.nextcloud.com:443' },
  { urls: 'stun:global.stun.twilio.com:3478' },
  { urls: 'stun:stun.relay.metered.ca:80' },
  ...getBuiltInTurnServers(),
];

export function getPeerServerOptions(): {
  host?: string;
  port?: number;
  path?: string;
  secure?: boolean;
} {
  const host = import.meta.env.VITE_PEER_HOST?.trim();
  if (!host) return {};
  const portRaw = Number(import.meta.env.VITE_PEER_PORT);
  const path = import.meta.env.VITE_PEER_PATH?.trim() || '/';
  const secure = import.meta.env.VITE_PEER_SECURE !== 'false';
  return {
    host,
    ...(Number.isFinite(portRaw) && portRaw > 0 ? { port: portRaw } : {}),
    path,
    secure,
  };
}
