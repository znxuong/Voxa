import React, { useState, useRef, useEffect } from 'react';
import {
  AlertCircle,
  AudioWaveform,
  Check,
  Cpu,
  Crown,
  HeadphoneOff,
  Headphones,
  ImagePlus,
  Keyboard,
  LayoutGrid,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wifi,
  X,
  ZoomIn,
} from 'lucide-react';
import { Friend, Message, NoiseSuppressionMode, VoiceInputMode } from '../types';
import { useLanguage } from '../i18n';
import { resizeImageFile } from '../utils/avatar';

interface VoiceStageProps {
  inRoom: boolean;
  isHost: boolean;
  isConnecting: boolean;
  connectionStatus: string;
  currentUser: Friend;
  participants: Friend[];
  messages: Message[];
  onSendMessage: (text: string, imageUrl?: string) => void;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
  audioLevel: number;
  activeRoomCode: string;
  activeRoomName: string;
  activeNoiseEngine: NoiseSuppressionMode;
  noiseMode: NoiseSuppressionMode;
  onChangeNoiseMode: (mode: NoiseSuppressionMode) => void;
  voiceInputMode: VoiceInputMode;
  onChangeVoiceInputMode: (mode: VoiceInputMode) => void;
  isPttPressed: boolean;
  pttKeyLabel: string;
  micMonitorEnabled: boolean;
  onToggleMicMonitor: () => void;
  onStartMicCheck: () => void;
  onSetPeerVolume: (peerId: string, volume: number) => void;
  onToggleLocalMutePeer: (peerId: string) => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onCancelConnecting: () => void;
  onLeaveRoom: () => void;
  roomNotification: string | null;
  onClearNotification: () => void;
  activeNav: 'chat' | 'members' | 'audio';
  onChangeNav: (nav: 'chat' | 'members' | 'audio') => void;
  realRamUsageMb: number;
}

const VU_SEGMENTS = 28;

export const VoiceStage: React.FC<VoiceStageProps> = ({
  inRoom,
  isHost,
  isConnecting,
  connectionStatus,
  currentUser,
  participants,
  messages,
  onSendMessage,
  isMuted,
  isDeafened,
  isSpeaking,
  audioLevel,
  activeRoomCode,
  activeRoomName,
  activeNoiseEngine,
  noiseMode,
  onChangeNoiseMode,
  voiceInputMode,
  onChangeVoiceInputMode,
  isPttPressed,
  pttKeyLabel,
  micMonitorEnabled,
  onToggleMicMonitor,
  onStartMicCheck,
  onSetPeerVolume,
  onToggleLocalMutePeer,
  onOpenSettings,
  onToggleMute,
  onToggleDeafen,
  onCancelConnecting,
  onLeaveRoom,
  roomNotification,
  onClearNotification,
  activeNav,
  onChangeNav,
  realRamUsageMb,
}) => {
  const { t } = useLanguage();
  const [inputText, setInputText] = useState('');
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [volumePeerId, setVolumePeerId] = useState<string | null>(null);
  const [micInitialized, setMicInitialized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (audioLevel > 0 || inRoom) {
      setMicInitialized(true);
    }
  }, [audioLevel, inRoom]);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const allParticipants = [
    { ...currentUser, isSpeaking: isSpeaking && !isMuted, isMuted, isDeafened, isLocal: true },
    ...participants.map((p) => ({ ...p, isLocal: false })),
  ];

  const speakingNames = allParticipants
    .filter((p) => p.isSpeaking && !p.isMuted)
    .map((p) => p.name);

  const cycleNoiseMode = () => {
    const order: NoiseSuppressionMode[] = ['gtcrn', 'rnnoise', 'webrtc', 'off'];
    const idx = order.indexOf(noiseMode);
    onChangeNoiseMode(order[(idx + 1) % order.length]);
  };

  const handleImageFile = async (file: File) => {
    try {
      const dataUrl = await resizeImageFile(file, 1024, 0.84);
      setPendingImage(dataUrl);
    } catch {}
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          handleImageFile(file);
          e.preventDefault();
          break;
        }
      }
    }
  };

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inRoom || (!inputText.trim() && !pendingImage)) return;
    onSendMessage(inputText.trim(), pendingImage || undefined);
    setInputText('');
    setPendingImage(null);
  };

  const noiseShortMap: Record<NoiseSuppressionMode, string> = {
    gtcrn: 'GTCRN AI',
    rnnoise: 'RNNoise AI',
    webrtc: 'WebRTC',
    off: 'Tắt lọc',
  };

  const noiseFullLabel = t(`stage.noiseMode.${activeNoiseEngine}`);
  const activeSegments = isMuted
    ? 0
    : Math.round((Math.min(100, audioLevel) / 100) * VU_SEGMENTS);

  const renderAudioWorkbench = () => (
    <div className="flex-1 overflow-y-auto p-5">
      <div className="max-w-[840px] w-full mx-auto space-y-3.5">
        {/* Top Workspace Header Card */}
        <div className="surface-card rounded-lg px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#232A3B] border border-[#34405B] flex items-center justify-center text-[#60A5FA] shrink-0">
              <AudioWaveform className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[14.5px] font-semibold text-[#F1F5F9] truncate">
                {inRoom
                  ? `Âm thanh phòng — ${activeRoomName || `#${activeRoomCode}`}`
                  : 'Không gian Thoại & Tin nhắn P2P'}
              </h1>
              <p className="text-[12.5px] text-[#A8B1C2] mt-0.5 truncate">
                {inRoom
                  ? 'Tinh chỉnh bộ lọc tách giọng AI và nghe thử chất lượng micro theo thời gian thực.'
                  : 'Tạo phòng thoại ở cột bên trái, chia sẻ mã phòng để nói chuyện rõ nét và nhắn tin cùng bạn bè.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {inRoom && (
              <button
                type="button"
                onClick={() => onChangeNav('chat')}
                className="h-8 px-3 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-white text-[12.5px] font-medium transition-colors"
              >
                Về khung Chat
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSettings}
              className="h-8 px-3 rounded-md bg-[#232735] hover:bg-[#2F3548] border border-[#333A4E] text-[12.5px] font-medium text-[#F1F5F9] flex items-center gap-1.5 transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-[#A8B1C2]" />
              <span>Cài đặt</span>
            </button>
          </div>
        </div>

        {/* Two-Column Pro Audio Bench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Mic Input & LED VU Meter */}
          <div className="lg:col-span-7 surface-card rounded-lg p-4 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[13.5px] font-semibold text-[#F1F5F9]">
                  Kiểm tra Micro &amp; Mức thu âm
                </h2>
                <p className="text-[12px] text-[#94A3B8] mt-0.5">
                  Kích hoạt micro để kiểm tra độ sạch giọng nói trước khi trò chuyện.
                </p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-md text-[11.5px] font-medium border whitespace-nowrap shrink-0 ${
                  isMuted
                    ? 'bg-[#EF4444]/15 border-[#EF4444]/35 text-[#FCA5A5]'
                    : isSpeaking
                    ? 'bg-[#22C55E]/15 border-[#22C55E]/35 text-[#4ADE80]'
                    : 'bg-[#222634] border-[#30374A] text-[#CBD5E1]'
                }`}
              >
                {isMuted ? 'Mic đang tắt' : isSpeaking ? 'Đang thu giọng' : 'Chờ giọng nói'}
              </span>
            </div>

            {/* Segmented Hardware LED Meter */}
            <div className="rounded-lg bg-[#111318] border border-[#262B38] p-3.5 space-y-2.5">
              <div className="flex items-center gap-1" aria-label="Mic level meter">
                {Array.from({ length: VU_SEGMENTS }).map((_, idx) => {
                  const lit = idx < activeSegments;
                  let barColor = 'bg-[#222633]';
                  if (lit) {
                    if (idx >= VU_SEGMENTS - 4) barColor = 'bg-[#EF4444]';
                    else if (idx >= VU_SEGMENTS - 9) barColor = 'bg-[#F59E0B]';
                    else barColor = 'bg-[#22C55E]';
                  }
                  return (
                    <span
                      key={idx}
                      className={`h-4 flex-1 rounded-[2px] transition-colors duration-75 ${barColor}`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11.5px] font-mono-code text-[#8E98AC]">
                <span>-60 dB</span>
                <span className="text-[#CBD5E1] font-medium">
                  MỨC THU: {isMuted ? 'ĐANG TẮT' : `${Math.round(audioLevel)}%`}
                </span>
                <span>0 dB</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!micInitialized && (
                <button
                  type="button"
                  onClick={() => {
                    setMicInitialized(true);
                    onStartMicCheck();
                  }}
                  className="h-8 px-3 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-white text-[12.5px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Kích hoạt Micro</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMicInitialized(true);
                  onStartMicCheck();
                  onToggleMicMonitor();
                }}
                className={`h-8 px-3 rounded-md border text-[12.5px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  micMonitorEnabled
                    ? 'bg-[#22C55E] border-[#22C55E] text-[#0C0D0F]'
                    : 'bg-[#232735] hover:bg-[#2E3446] border-[#333A4E] text-[#F1F5F9]'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{micMonitorEnabled ? 'Dừng nghe thử' : 'Nghe thử giọng'}</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeVoiceInputMode(voiceInputMode === 'vad' ? 'ptt' : 'vad')}
                className="h-8 px-3 rounded-md bg-[#232735] hover:bg-[#2E3446] border border-[#333A4E] text-[12.5px] text-[#CBD5E1] hover:text-white flex items-center gap-1.5 whitespace-nowrap transition-colors ml-auto"
              >
                <Keyboard className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>
                  {voiceInputMode === 'ptt' ? `Giữ [${pttKeyLabel}]` : 'Thu tự động (VAD)'}
                </span>
              </button>
            </div>
          </div>

          {/* AI Noise Isolation Selector */}
          <div className="lg:col-span-5 surface-card rounded-lg p-4 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[13.5px] font-semibold text-[#F1F5F9]">
                Bộ lọc tách giọng AI
              </h2>
              <span className="font-mono-code text-[11px] font-medium text-[#4ADE80] bg-[#22C55E]/10 border border-[#22C55E]/25 px-2 py-0.5 rounded">
                DSP 48kHz
              </span>
            </div>

            <div className="space-y-1.5">
              {(
                [
                  { id: 'gtcrn', title: 'AI GTCRN', desc: 'Tách giọng sâu, cắt ồn quạt & phím cơ' },
                  { id: 'rnnoise', title: 'AI RNNoise SIMD', desc: 'Nhẹ CPU, phù hợp máy cấu hình thấp' },
                  { id: 'webrtc', title: 'WebRTC Chuẩn', desc: 'Bộ lọc mặc định của hệ thống' },
                  { id: 'off', title: 'Thu âm gốc', desc: 'Tắt bộ lọc để giữ nguyên mic phòng thu' },
                ] as const
              ).map((item) => {
                const active = noiseMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeNoiseMode(item.id)}
                    className={`w-full px-3 py-2 rounded-md border text-left flex items-center justify-between gap-2.5 transition-colors ${
                      active
                        ? 'bg-[#202A3E] border-[#3B82F6] text-white'
                        : 'bg-[#13151C] border-[#262B38] text-[#CBD5E1] hover:border-[#3A4154]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-[#F1F5F9] leading-tight">
                        {item.title}
                      </div>
                      <div className="text-[11.5px] text-[#8E98AC] truncate mt-0.5">
                        {item.desc}
                      </div>
                    </div>
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                          : 'border-[#40485C] bg-transparent'
                      }`}
                    >
                      {active && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Technical Telemetry Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="surface-card rounded-lg px-3.5 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-[#222736] border border-[#2F364A] flex items-center justify-center text-[#60A5FA] shrink-0">
              <Radio className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E98AC]">
                Kết nối P2P
              </div>
              <div className="text-[12.5px] font-medium text-[#F1F5F9] truncate mt-0.5">
                WebRTC Opus 48 kHz
              </div>
            </div>
          </div>

          <div className="surface-card rounded-lg px-3.5 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-[#222736] border border-[#2F364A] flex items-center justify-center text-[#4ADE80] shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E98AC]">
                Bộ xử lý đang bật
              </div>
              <div className="text-[12.5px] font-medium text-[#F1F5F9] truncate mt-0.5">
                {noiseFullLabel}
              </div>
            </div>
          </div>

          <div className="surface-card rounded-lg px-3.5 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-[#222736] border border-[#2F364A] flex items-center justify-center text-[#34D399] shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E98AC]">
                Tài nguyên sử dụng
              </div>
              <div className="font-mono-code text-[12.5px] font-semibold text-[#4ADE80] truncate mt-0.5">
                {realRamUsageMb.toFixed(1)} MB RAM · Nhẹ máy
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <main
      onClick={() => setVolumePeerId(null)}
      className="flex-1 h-full bg-[#111318] flex flex-col min-w-0 select-none overflow-hidden"
    >
      {/* Top Toolbar (48px aligned with Sidebar) */}
      <header className="h-12 px-4 border-b border-[#252936] bg-[#16181F] flex items-center justify-between gap-3 shrink-0">
        {/* Left: Room Tabs (in-room) or Lobby Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          {inRoom ? (
            <>
              <div className="h-8 p-0.5 rounded-md bg-[#111318] border border-[#282D3B] inline-flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeNav('chat')}
                  className={`h-[26px] px-2.5 rounded text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                    activeNav === 'chat'
                      ? 'bg-[#252A38] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Thoại &amp; Chat</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeNav('members')}
                  className={`h-[26px] px-2.5 rounded text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                    activeNav === 'members'
                      ? 'bg-[#252A38] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Thành viên ({allParticipants.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onChangeNav('audio');
                    onStartMicCheck();
                  }}
                  className={`h-[26px] px-2.5 rounded text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                    activeNav === 'audio'
                      ? 'bg-[#252A38] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Âm thanh</span>
                </button>
              </div>

              <div className="hidden md:flex items-center gap-2 text-[12.5px] truncate">
                <span className="text-[#3A4154]">|</span>
                {activeRoomName && (
                  <span className="font-semibold text-[#F1F5F9] truncate max-w-[180px]">
                    {activeRoomName}
                  </span>
                )}
                <span className="font-mono-code text-[12px] text-[#94A3B8]">#{activeRoomCode}</span>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-[13px] truncate">
              <span className="font-semibold text-[#F1F5F9]">Studio Âm thanh &amp; P2P</span>
              <span className="text-[#475569]">/</span>
              <span className={isConnecting ? 'text-[#FBBF24] font-medium truncate' : 'text-[#94A3B8] truncate'}>
                {isConnecting ? connectionStatus : 'Sẵn sàng kết nối'}
              </span>
            </div>
          )}
        </div>

        {/* Right: Hardware Audio Dock */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={cycleNoiseMode}
            className="hidden sm:flex h-8 px-2.5 rounded-md bg-[#202430] hover:bg-[#2A2F3F] border border-[#30374A] text-[12px] font-medium text-[#CBD5E1] hover:text-white items-center gap-1.5 transition-colors"
            title="Đổi nhanh chế độ lọc ồn AI"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>{noiseShortMap[activeNoiseEngine]}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`h-8 px-2.5 rounded-md border text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
              !isMuted
                ? 'bg-[#202430] hover:bg-[#2A2F3F] border-[#30374A] text-[#F1F5F9]'
                : 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#FCA5A5]'
            }`}
            title={isMuted ? t('dock.micOn') : t('dock.micOff')}
          >
            {isMuted ? (
              <MicOff className="w-3.5 h-3.5 text-[#FCA5A5]" />
            ) : (
              <Mic className="w-3.5 h-3.5 text-[#22C55E]" />
            )}
            <span>{isMuted ? 'Mic tắt' : 'Mic bật'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDeafen}
            className={`h-8 w-8 rounded-md border flex items-center justify-center transition-colors ${
              isDeafened
                ? 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#FCA5A5]'
                : 'bg-[#202430] hover:bg-[#2A2F3F] border-[#30374A] text-[#CBD5E1] hover:text-white'
            }`}
            title={isDeafened ? t('dock.deafenOn') : t('dock.deafenOff')}
          >
            {isDeafened ? (
              <HeadphoneOff className="w-4 h-4" />
            ) : (
              <Headphones className="w-4 h-4" />
            )}
          </button>

          {!inRoom && isConnecting && (
            <button
              type="button"
              onClick={onCancelConnecting}
              className="h-8 px-2.5 rounded-md bg-[#EF4444]/15 hover:bg-[#EF4444] border border-[#EF4444]/40 text-[#FCA5A5] hover:text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Hủy kết nối</span>
            </button>
          )}

          {inRoom && (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="h-8 px-3 rounded-md bg-[#EF4444] hover:bg-[#DC2626] text-white text-[12px] font-semibold flex items-center gap-1.5 transition-colors"
              title={isHost ? t('left.endRoom') : t('left.leaveRoom')}
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>{isHost ? t('left.endRoom') : t('left.leaveRoom')}</span>
            </button>
          )}
        </div>
      </header>

      {/* Dismissible Notification */}
      {roomNotification && (
        <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-lg bg-[#1D202A] border border-[#F59E0B]/45 flex items-center justify-between text-[#FDE68A] text-[12.5px] shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <span>{roomNotification}</span>
          </div>
          <button
            type="button"
            onClick={onClearNotification}
            className="p-1 rounded hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* VIEW: Lobby / Audio Workbench OR In-Room Views */}
      {!inRoom || activeNav === 'audio' ? (
        renderAudioWorkbench()
      ) : activeNav === 'members' ? (
        /* Desktop Call Grid */
        <div className="flex-1 overflow-y-auto p-5">
          <div
            className={`grid gap-3.5 max-w-4xl mx-auto ${
              allParticipants.length === 1
                ? 'grid-cols-1 max-w-sm'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {allParticipants.map((person) => {
              const speaking = !!person.isSpeaking && !person.isMuted;
              return (
                <div
                  key={person.id}
                  className={`surface-card rounded-lg p-4 flex flex-col justify-between gap-3 transition-colors ${
                    speaking ? '!border-[#22C55E]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <img
                          src={person.avatar}
                          alt={person.name}
                          className={`w-11 h-11 rounded-full object-cover ${
                            speaking ? 'ring-2 ring-[#22C55E]' : 'ring-1 ring-white/10'
                          }`}
                        />
                        {person.isMuted && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#EF4444] border-2 border-[#1A1D26] flex items-center justify-center text-white">
                            <MicOff className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13.5px] font-semibold text-[#F1F5F9] truncate">
                            {person.name}
                          </span>
                          {person.isHost && <Crown className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />}
                        </div>
                        <div
                          className={`text-[12px] mt-0.5 ${
                            person.isMuted
                              ? 'text-[#F87171]'
                              : speaking
                              ? 'text-[#4ADE80] font-medium'
                              : 'text-[#94A3B8]'
                          }`}
                        >
                          {person.isMuted
                            ? 'Đã tắt mic'
                            : speaking
                            ? 'Đang nói...'
                            : person.isLocal
                            ? 'Bạn'
                            : 'Đang nghe'}
                        </div>
                      </div>
                    </div>

                    {!person.isLocal && person.pingMs != null && (
                      <span className="font-mono-code text-[11px] font-medium text-[#4ADE80] bg-[#12141A] border border-[#282D3B] px-2 py-0.5 rounded flex items-center gap-1 shrink-0">
                        <Wifi className="w-3 h-3" /> {person.pingMs}ms
                      </span>
                    )}
                  </div>

                  {!person.isLocal && (
                    <div className="flex items-center gap-2.5 pt-2.5 border-t border-[#282D3B]">
                      <button
                        type="button"
                        onClick={() => onToggleLocalMutePeer(person.id)}
                        className={`p-1.5 rounded transition-colors ${
                          person.isLocallyMuted
                            ? 'text-[#F87171] bg-[#EF4444]/15'
                            : 'text-[#A8B1C2] hover:text-white'
                        }`}
                      >
                        {person.isLocallyMuted ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        step={5}
                        value={person.isLocallyMuted ? 0 : person.volume ?? 100}
                        onChange={(e) => onSetPeerVolume(person.id, Number(e.target.value))}
                        className="studio-slider flex-1"
                      />
                      <span className="font-mono-code text-[11.5px] text-[#CBD5E1] w-10 text-right">
                        {person.isLocallyMuted ? '0%' : `${person.volume ?? 100}%`}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* ACTIVE ROOM VIEW: Voice Strip + High-Contrast Grouped Chat Feed */
        <>
          {/* Voice Participants Strip */}
          <div className="px-4 py-2 border-b border-[#252936] bg-[#14161D] flex items-center gap-2 overflow-x-auto shrink-0">
            {allParticipants.map((person) => {
              const speaking = !!person.isSpeaking && !person.isMuted;
              const menuOpen = volumePeerId === person.id;

              return (
                <div key={person.id} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!person.isLocal) {
                        setVolumePeerId(menuOpen ? null : person.id);
                      }
                    }}
                    className={`h-8 px-2.5 rounded-md border flex items-center gap-2 text-left transition-colors ${
                      speaking
                        ? 'bg-[#17261E] border-[#22C55E]/60'
                        : 'bg-[#1D202A] border-[#2D3343] hover:border-[#3E475D]'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={person.avatar}
                        alt={person.name}
                        className={`w-5 h-5 rounded-full object-cover ${
                          speaking ? 'ring-1.5 ring-[#22C55E]' : ''
                        }`}
                      />
                      {person.isMuted && (
                        <MicOff className="w-2.5 h-2.5 text-[#F87171] absolute -bottom-0.5 -right-1 bg-[#1D202A] rounded-full" />
                      )}
                    </div>
                    <span className="text-[12.5px] font-medium text-[#F1F5F9] max-w-[110px] truncate">
                      {person.name}
                    </span>
                    {!person.isLocal && (
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#8E98AC]" />
                    )}
                  </button>

                  {!person.isLocal && menuOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute left-0 top-10 z-30 w-56 surface-card rounded-lg p-3 shadow-2xl space-y-2.5 animate-fade-in"
                    >
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="font-semibold text-[#F1F5F9] truncate">{person.name}</span>
                        <span className="font-mono-code text-[12px] font-medium text-[#60A5FA]">
                          {person.isLocallyMuted ? '0%' : `${person.volume ?? 100}%`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={200}
                        step={5}
                        value={person.isLocallyMuted ? 0 : person.volume ?? 100}
                        onChange={(e) => onSetPeerVolume(person.id, Number(e.target.value))}
                        className="studio-slider w-full"
                      />
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => onSetPeerVolume(person.id, 100)}
                          className="px-2.5 py-1 rounded bg-[#252A38] text-[11.5px] text-[#CBD5E1] hover:text-white"
                        >
                          100%
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleLocalMutePeer(person.id)}
                          className={`px-2.5 py-1 rounded text-[11.5px] font-medium ${
                            person.isLocallyMuted
                              ? 'bg-[#EF4444]/20 text-[#FCA5A5]'
                              : 'bg-[#252A38] text-[#CBD5E1] hover:text-[#FCA5A5]'
                          }`}
                        >
                          {person.isLocallyMuted ? 'Mở tiếng' : 'Tắt tiếng'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Chat Message Stream */}
          <div className="flex-1 overflow-y-auto px-5 py-3.5">
            <div className="pb-3 mb-3 border-b border-[#232734] flex items-center justify-between text-[11.5px] text-[#8E98AC]">
              <span className="font-mono-code font-medium text-[#A8B1C2]">
                {activeRoomName ? `${activeRoomName.toUpperCase()} · ` : ''}ROOM #{activeRoomCode} · OPUS 48KHZ P2P
              </span>
              <span>Tin nhắn chỉ lưu trong phiên hiện tại</span>
            </div>

            {messages.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-[13px] text-[#8E98AC]">{t('chat.empty')}</p>
              </div>
            ) : (
              <div className="space-y-1">
                {messages.map((msg, index) => {
                  if (msg.isSystem) {
                    return (
                      <div
                        key={msg.id}
                        className="py-1.5 flex items-center gap-2 text-[12px] font-mono-code text-[#8E98AC]"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#475569]" />
                        <span>{msg.content}</span>
                        <span className="text-[#64748B]">{msg.timestamp}</span>
                      </div>
                    );
                  }

                  const prev = index > 0 ? messages[index - 1] : null;
                  const isGrouped =
                    prev !== null && !prev.isSystem && prev.senderId === msg.senderId;
                  const isMe = msg.senderId === currentUser.id;

                  return (
                    <div
                      key={msg.id}
                      className={`group rounded-md px-2.5 py-1.5 transition-colors ${
                        isMe
                          ? 'bg-[#171E2C]/65 hover:bg-[#1A2334]/80'
                          : 'hover:bg-[#191C25]'
                      } ${isGrouped ? '' : 'mt-2.5'}`}
                    >
                      {!isGrouped ? (
                        <div className="flex items-start gap-2.5">
                          <img
                            src={msg.senderAvatar}
                            alt={msg.senderName}
                            className="w-7 h-7 rounded-md object-cover mt-0.5 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-semibold text-[#F1F5F9]">
                                {msg.senderName}
                              </span>
                              {isMe && (
                                <span className="px-1.5 py-0.5 rounded bg-[#3B82F6]/20 text-[#93C5FD] text-[10.5px] font-medium leading-none">
                                  Bạn
                                </span>
                              )}
                              <span className="font-mono-code text-[11px] text-[#8E98AC]">
                                {msg.timestamp}
                              </span>
                            </div>

                            {msg.content && (
                              <p className="text-[13px] leading-[1.5] text-[#E2E8F0] break-words whitespace-pre-wrap select-text mt-1">
                                {msg.content}
                              </p>
                            )}

                            {msg.imageUrl && (
                              <div className="relative inline-block mt-2 group/img rounded-lg overflow-hidden border border-[#2D3344] bg-[#16181F]">
                                <img
                                  src={msg.imageUrl}
                                  alt="Attachment"
                                  onClick={() => setLightboxImage(msg.imageUrl!)}
                                  className="max-h-56 max-w-md object-cover cursor-pointer"
                                />
                                <button
                                  type="button"
                                  onClick={() => setLightboxImage(msg.imageUrl!)}
                                  className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-[#111318]/90 border border-white/15 text-[#F1F5F9] text-[11.5px] font-medium flex items-center gap-1 opacity-0 group-hover/img:opacity-100 transition-opacity"
                                >
                                  <ZoomIn className="w-3.5 h-3.5" /> Phóng to
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2.5">
                          <span className="w-7 text-right font-mono-code text-[10.5px] text-[#64748B] opacity-0 group-hover:opacity-100 select-none pt-0.5 shrink-0">
                            {msg.timestamp}
                          </span>
                          <div className="flex-1 min-w-0">
                            {msg.content && (
                              <p className="text-[13px] leading-[1.5] text-[#E2E8F0] break-words whitespace-pre-wrap select-text">
                                {msg.content}
                              </p>
                            )}
                            {msg.imageUrl && (
                              <div className="relative inline-block mt-1.5 group/img rounded-lg overflow-hidden border border-[#2D3344] bg-[#16181F]">
                                <img
                                  src={msg.imageUrl}
                                  alt="Attachment"
                                  onClick={() => setLightboxImage(msg.imageUrl!)}
                                  className="max-h-56 max-w-md object-cover cursor-pointer"
                                />
                                <button
                                  type="button"
                                  onClick={() => setLightboxImage(msg.imageUrl!)}
                                  className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-[#111318]/90 border border-white/15 text-[#F1F5F9] text-[11.5px] font-medium flex items-center gap-1 opacity-0 group-hover/img:opacity-100 transition-opacity"
                                >
                                  <ZoomIn className="w-3.5 h-3.5" /> Phóng to
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Composer */}
          <form
            onSubmit={handleSubmitChat}
            className="px-4 py-3 border-t border-[#252936] bg-[#14161D] space-y-2 shrink-0"
          >
            {pendingImage && (
              <div className="relative inline-block rounded-md overflow-hidden border border-[#3B82F6] bg-[#1A1D26] p-1">
                <img
                  src={pendingImage}
                  alt="Preview"
                  className="h-14 w-auto rounded object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  className="absolute top-1 right-1 p-0.5 rounded bg-[#111318] text-white hover:bg-[#EF4444]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 bg-[#1B1E28] border border-[#2D3343] focus-within:border-[#3B82F6] rounded-lg px-3 py-1.5 transition-colors">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-7 h-7 rounded text-[#94A3B8] hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-colors shrink-0"
                title={t('chat.uploadImage')}
              >
                <ImagePlus className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onPaste={handlePaste}
                placeholder={`Nhắn tin trong ${activeRoomName || `#${activeRoomCode}`} (Ctrl+V dán ảnh)...`}
                className="bg-transparent flex-1 text-[13px] text-[#F1F5F9] placeholder-[#7D879B] outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={!inputText.trim() && !pendingImage}
                className="h-7 px-3 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-white text-[12px] font-semibold flex items-center gap-1.5 disabled:opacity-40 transition-colors shrink-0"
              >
                <span>Gửi</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between px-0.5 text-[11.5px] text-[#8E98AC]">
              <div>
                {speakingNames.length > 0 ? (
                  <span className="flex items-center gap-1.5 text-[#4ADE80] font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                    {speakingNames.join(', ')} đang nói
                  </span>
                ) : voiceInputMode === 'ptt' ? (
                  <span>
                    {isPttPressed
                      ? `Đang giữ [${pttKeyLabel}] — Đang truyền giọng nói`
                      : `Nhấn giữ [${pttKeyLabel}] để truyền giọng nói`}
                  </span>
                ) : (
                  <span>Tự động thu giọng (VAD) · Đã bật lọc ồn</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onChangeVoiceInputMode(voiceInputMode === 'vad' ? 'ptt' : 'vad')}
                className="text-[#A8B1C2] hover:text-white font-medium transition-colors"
              >
                Chế độ: {voiceInputMode === 'vad' ? 'Tự động (VAD)' : 'Nhấn giữ (PTT)'}
              </button>
            </div>
          </form>
        </>
      )}

      {lightboxImage && (
        <div
          className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-6"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-9 right-0 px-2.5 py-1 rounded bg-[#1E222D] border border-[#343B4E] text-[#F1F5F9] text-[12px] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Đóng (ESC)
            </button>
            <img
              src={lightboxImage}
              alt="Preview"
              className="max-h-[85vh] max-w-full rounded-lg object-contain border border-white/15"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </main>
  );
};
