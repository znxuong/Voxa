import React, { useState, useRef, useEffect } from 'react';
import {
  AlertCircle,
  Check,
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
      <div className="max-w-[820px] w-full mx-auto space-y-3">
        {/* Top Workspace Banner */}
        <div className="rounded-[8px] bg-[#121316] border border-white/[0.07] px-4 py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[14px] font-semibold text-[#ECEEF2] truncate">
              {inRoom
                ? `Thiết lập âm thanh trực tiếp — ${activeRoomName || `Phòng #${activeRoomCode}`}`
                : 'Không gian Thoại & Tin nhắn P2P'}
            </h1>
            <p className="text-[12px] text-[#8F95A3] mt-0.5 truncate">
              {inRoom
                ? 'Điều chỉnh bộ lọc tách giọng và nghe thử âm thanh đầu vào theo thời gian thực.'
                : 'Tạo phòng mới hoặc nhập mã 6 ký tự ở cột bên trái để bắt đầu trò chuyện.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {inRoom && (
              <button
                type="button"
                onClick={() => onChangeNav('chat')}
                className="h-7 px-3 rounded-[5px] bg-[#2E6BE6] hover:bg-[#2459C7] text-white text-[12px] font-medium transition-colors"
              >
                Về khung Chat
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSettings}
              className="h-7 px-2.5 rounded-[5px] bg-[#181A1F] hover:bg-[#20232A] border border-white/[0.08] text-[12px] font-medium text-[#ECEEF2] flex items-center gap-1.5 transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-[#8F95A3]" />
              <span>Cài đặt</span>
            </button>
          </div>
        </div>

        {/* Two-Column Pro Audio Bench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Mic Input & LED VU Meter */}
          <div className="lg:col-span-7 rounded-[8px] bg-[#121316] border border-white/[0.07] p-4 flex flex-col justify-between space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[13px] font-semibold text-[#ECEEF2]">
                  Kiểm tra Micro &amp; Mức thu âm
                </h2>
                <p className="text-[11.5px] text-[#5A606D] mt-0.5">
                  Kích hoạt micro để kiểm tra độ sạch giọng nói qua bộ lọc AI.
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-[4px] text-[11px] font-medium whitespace-nowrap shrink-0 ${
                  isMuted
                    ? 'bg-[#E5484D]/15 text-[#F87171]'
                    : isSpeaking
                    ? 'bg-[#22C55E]/15 text-[#4ADE80]'
                    : 'bg-white/[0.05] text-[#8F95A3]'
                }`}
              >
                {isMuted ? 'Mic đang tắt' : isSpeaking ? 'Đang thu giọng' : 'Chờ giọng nói'}
              </span>
            </div>

            {/* Segmented Hardware LED Meter */}
            <div className="rounded-[6px] bg-[#0C0D0F] border border-white/[0.06] p-3 space-y-2">
              <div className="flex items-center gap-1" aria-label="Mic level meter">
                {Array.from({ length: VU_SEGMENTS }).map((_, idx) => {
                  const lit = idx < activeSegments;
                  let barColor = 'bg-[#1A1D24]';
                  if (lit) {
                    if (idx >= VU_SEGMENTS - 4) barColor = 'bg-[#E5484D]';
                    else if (idx >= VU_SEGMENTS - 9) barColor = 'bg-[#E5A00D]';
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

              <div className="flex items-center justify-between text-[11px] font-mono-code text-[#5A606D]">
                <span>-60 dB</span>
                <span className="text-[#8F95A3]">
                  INPUT: {isMuted ? 'MUTED' : `${Math.round(audioLevel)}%`}
                </span>
                <span>0 dB</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!micInitialized && (
                <button
                  type="button"
                  onClick={() => {
                    setMicInitialized(true);
                    onStartMicCheck();
                  }}
                  className="h-7 px-2.5 rounded-[5px] bg-[#2E6BE6] hover:bg-[#2459C7] text-white text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors"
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
                className={`h-7 px-2.5 rounded-[5px] border text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  micMonitorEnabled
                    ? 'bg-[#22C55E] border-[#22C55E] text-[#0C0D0F]'
                    : 'bg-[#181A1F] hover:bg-[#20232A] border-white/[0.08] text-[#ECEEF2]'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{micMonitorEnabled ? 'Dừng nghe thử' : 'Nghe thử giọng'}</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeVoiceInputMode(voiceInputMode === 'vad' ? 'ptt' : 'vad')}
                className="h-7 px-2.5 rounded-[5px] bg-[#181A1F] hover:bg-[#20232A] border border-white/[0.08] text-[12px] text-[#8F95A3] hover:text-[#ECEEF2] flex items-center gap-1.5 whitespace-nowrap transition-colors ml-auto"
              >
                <Keyboard className="w-3.5 h-3.5 text-[#2E6BE6]" />
                <span>
                  {voiceInputMode === 'ptt' ? `Giữ [${pttKeyLabel}]` : 'Thu tự động (VAD)'}
                </span>
              </button>
            </div>
          </div>

          {/* AI Noise Isolation Selector */}
          <div className="lg:col-span-5 rounded-[8px] bg-[#121316] border border-white/[0.07] p-4 flex flex-col justify-between space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-[#ECEEF2]">
                Bộ lọc tách tạp âm
              </h2>
              <span className="font-mono-code text-[10.5px] text-[#4ADE80]">DSP 48kHz</span>
            </div>

            <div className="space-y-1.5">
              {(
                [
                  { id: 'gtcrn', title: 'AI GTCRN', desc: 'Tách giọng sâu, cắt ồn quạt & phím' },
                  { id: 'rnnoise', title: 'AI RNNoise SIMD', desc: 'Tối ưu CPU cho máy cấu hình nhẹ' },
                  { id: 'webrtc', title: 'WebRTC Chuẩn', desc: 'Bộ lọc mặc định hệ thống' },
                  { id: 'off', title: 'Thu âm gốc', desc: 'Không xử lý lọc ồn' },
                ] as const
              ).map((item) => {
                const active = noiseMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeNoiseMode(item.id)}
                    className={`w-full px-2.5 py-2 rounded-[6px] border text-left flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#2E6BE6]/10 border-[#2E6BE6] text-white'
                        : 'bg-[#0C0D0F] border-white/[0.06] text-[#8F95A3] hover:border-white/[0.14] hover:text-[#ECEEF2]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-[#ECEEF2] leading-tight">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[#5A606D] truncate mt-0.5">{item.desc}</div>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#2E6BE6] border-[#2E6BE6] text-white'
                          : 'border-white/[0.15] bg-transparent'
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

        {/* Technical Specs Footer Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-[6px] bg-[#121316] border border-white/[0.06] px-3.5 py-2.5">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#5A606D]">
              Truyền tải âm thanh
            </div>
            <div className="text-[12.5px] font-medium text-[#ECEEF2] mt-0.5">
              P2P WebRTC · Opus 48 kHz
            </div>
          </div>

          <div className="rounded-[6px] bg-[#121316] border border-white/[0.06] px-3.5 py-2.5">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#5A606D]">
              Chuỗi xử lý DSP
            </div>
            <div className="text-[12.5px] font-medium text-[#ECEEF2] mt-0.5 truncate">
              {noiseFullLabel}
            </div>
          </div>

          <div className="rounded-[6px] bg-[#121316] border border-white/[0.06] px-3.5 py-2.5">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#5A606D]">
              Tài nguyên hiện tại
            </div>
            <div className="text-[12.5px] font-medium text-[#4ADE80] font-mono-code mt-0.5">
              {realRamUsageMb.toFixed(1)} MB RAM · WebView2
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <main
      onClick={() => setVolumePeerId(null)}
      className="flex-1 h-full bg-[#0C0D0F] flex flex-col min-w-0 select-none overflow-hidden"
    >
      {/* Top Single Compact Toolbar (Aligned 44px with Sidebar) */}
      <header className="h-[44px] px-4 border-b border-white/[0.07] bg-[#121316] flex items-center justify-between gap-3 shrink-0">
        {/* Left: Room Tabs (in-room) or Lobby Context */}
        <div className="flex items-center gap-3 min-w-0">
          {inRoom ? (
            <>
              <div className="h-7 p-0.5 rounded-[5px] bg-[#0C0D0F] border border-white/[0.07] inline-flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeNav('chat')}
                  className={`h-[22px] px-2.5 rounded-[4px] text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                    activeNav === 'chat'
                      ? 'bg-[#20232A] text-[#ECEEF2]'
                      : 'text-[#8F95A3] hover:text-[#ECEEF2]'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Thoại &amp; Chat</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeNav('members')}
                  className={`h-[22px] px-2.5 rounded-[4px] text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                    activeNav === 'members'
                      ? 'bg-[#20232A] text-[#ECEEF2]'
                      : 'text-[#8F95A3] hover:text-[#ECEEF2]'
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
                  className={`h-[22px] px-2.5 rounded-[4px] text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                    activeNav === 'audio'
                      ? 'bg-[#20232A] text-[#ECEEF2]'
                      : 'text-[#8F95A3] hover:text-[#ECEEF2]'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Âm thanh</span>
                </button>
              </div>

              <div className="hidden md:flex items-center gap-2 text-[12px] text-[#8F95A3] truncate">
                <span className="text-white/15">|</span>
                {activeRoomName && (
                  <span className="font-medium text-[#ECEEF2] truncate max-w-[180px]">
                    {activeRoomName}
                  </span>
                )}
                <span className="font-mono-code font-medium text-[#8F95A3]">#{activeRoomCode}</span>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-[12.5px] truncate">
              <span className="font-medium text-[#ECEEF2]">Studio Âm thanh &amp; P2P</span>
              <span className="text-white/15">/</span>
              <span className={isConnecting ? 'text-[#FBBF24] truncate' : 'text-[#8F95A3] truncate'}>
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
            className="hidden sm:flex h-7 px-2 rounded-[5px] bg-[#181A1F] hover:bg-[#20232A] border border-white/[0.07] text-[11.5px] font-medium text-[#8F95A3] hover:text-[#ECEEF2] items-center gap-1.5 transition-colors"
            title="Đổi nhanh chế độ lọc ồn AI"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>{noiseShortMap[activeNoiseEngine]}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`h-7 px-2.5 rounded-[5px] border text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
              !isMuted
                ? 'bg-[#181A1F] hover:bg-[#20232A] border-white/[0.09] text-[#ECEEF2]'
                : 'bg-[#E5484D]/12 border-[#E5484D]/40 text-[#F87171]'
            }`}
            title={isMuted ? t('dock.micOn') : t('dock.micOff')}
          >
            {isMuted ? (
              <MicOff className="w-3.5 h-3.5 text-[#F87171]" />
            ) : (
              <Mic className="w-3.5 h-3.5 text-[#22C55E]" />
            )}
            <span>{isMuted ? 'Mic tắt' : 'Mic bật'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDeafen}
            className={`h-7 w-7 rounded-[5px] border flex items-center justify-center transition-colors ${
              isDeafened
                ? 'bg-[#E5484D]/12 border-[#E5484D]/40 text-[#F87171]'
                : 'bg-[#181A1F] hover:bg-[#20232A] border-white/[0.09] text-[#8F95A3] hover:text-[#ECEEF2]'
            }`}
            title={isDeafened ? t('dock.deafenOn') : t('dock.deafenOff')}
          >
            {isDeafened ? (
              <HeadphoneOff className="w-3.5 h-3.5" />
            ) : (
              <Headphones className="w-3.5 h-3.5" />
            )}
          </button>

          {!inRoom && isConnecting && (
            <button
              type="button"
              onClick={onCancelConnecting}
              className="h-7 px-2.5 rounded-[5px] bg-[#E5484D]/15 hover:bg-[#E5484D] border border-[#E5484D]/40 text-[#F87171] hover:text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Hủy kết nối</span>
            </button>
          )}

          {inRoom && (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="h-7 px-2.5 rounded-[5px] bg-[#E5484D] hover:bg-[#CE3A3F] text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors"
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
        <div className="mx-4 mt-3 px-3 py-2 rounded-[6px] bg-[#181A1F] border border-[#E5A00D]/40 flex items-center justify-between text-[#FDE68A] text-[12.5px] shrink-0">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#E5A00D] shrink-0" />
            <span>{roomNotification}</span>
          </div>
          <button
            type="button"
            onClick={onClearNotification}
            className="p-1 rounded-[4px] hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* VIEW: Lobby / Audio Workbench OR In-Room Views */}
      {!inRoom || activeNav === 'audio' ? (
        renderAudioWorkbench()
      ) : activeNav === 'members' ? (
        /* Compact Desktop Call Grid */
        <div className="flex-1 overflow-y-auto p-5">
          <div
            className={`grid gap-3 max-w-4xl mx-auto ${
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
                  className={`bg-[#121316] rounded-[8px] p-4 border flex flex-col justify-between gap-3 transition-colors ${
                    speaking ? 'border-[#22C55E]' : 'border-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <img
                          src={person.avatar}
                          alt={person.name}
                          className={`w-10 h-10 rounded-full object-cover ${
                            speaking ? 'ring-2 ring-[#22C55E]' : ''
                          }`}
                        />
                        {person.isMuted && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E5484D] border-2 border-[#121316] flex items-center justify-center text-white">
                            <MicOff className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-[13px] font-semibold text-[#ECEEF2] truncate">
                            {person.name}
                          </span>
                          {person.isHost && <Crown className="w-3.5 h-3.5 text-[#E5A00D] shrink-0" />}
                        </div>
                        <div
                          className={`text-[11.5px] ${
                            person.isMuted
                              ? 'text-[#E5484D]'
                              : speaking
                              ? 'text-[#4ADE80]'
                              : 'text-[#5A606D]'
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
                      <span className="font-mono-code text-[11px] text-[#4ADE80] bg-[#0C0D0F] border border-white/[0.06] px-2 py-0.5 rounded-[4px] flex items-center gap-1 shrink-0">
                        <Wifi className="w-3 h-3" /> {person.pingMs}ms
                      </span>
                    )}
                  </div>

                  {!person.isLocal && (
                    <div className="flex items-center gap-2.5 pt-2.5 border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => onToggleLocalMutePeer(person.id)}
                        className={`p-1 rounded-[4px] transition-colors ${
                          person.isLocallyMuted
                            ? 'text-[#E5484D] bg-[#E5484D]/15'
                            : 'text-[#8F95A3] hover:text-white'
                        }`}
                      >
                        {person.isLocallyMuted ? (
                          <VolumeX className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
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
                      <span className="font-mono-code text-[11px] text-[#8F95A3] w-9 text-right">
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
        /* ACTIVE ROOM VIEW: Compact Voice Strip + Grouped Commercial Desktop Thread */
        <>
          {/* Compact Voice Participants Strip */}
          <div className="px-4 py-2 border-b border-white/[0.06] bg-[#101114] flex items-center gap-1.5 overflow-x-auto shrink-0">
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
                    className={`h-7 px-2 rounded-[5px] border flex items-center gap-1.5 text-left transition-colors ${
                      speaking
                        ? 'bg-[#22C55E]/10 border-[#22C55E]/60'
                        : 'bg-[#181A1F] border-white/[0.07] hover:border-white/[0.15]'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={person.avatar}
                        alt={person.name}
                        className={`w-4 h-4 rounded-full object-cover ${
                          speaking ? 'ring-1 ring-[#22C55E]' : ''
                        }`}
                      />
                      {person.isMuted && (
                        <MicOff className="w-2.5 h-2.5 text-[#E5484D] absolute -bottom-0.5 -right-1 bg-[#181A1F] rounded-full" />
                      )}
                    </div>
                    <span className="text-[12px] font-medium text-[#ECEEF2] max-w-[100px] truncate">
                      {person.name}
                    </span>
                    {!person.isLocal && (
                      <SlidersHorizontal className="w-3 h-3 text-[#5A606D]" />
                    )}
                  </button>

                  {!person.isLocal && menuOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute left-0 top-9 z-30 w-52 bg-[#181A1F] border border-white/[0.12] rounded-[6px] p-3 shadow-xl space-y-2 animate-fade-in"
                    >
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[#ECEEF2] truncate">{person.name}</span>
                        <span className="font-mono-code text-[11.5px] text-[#60A5FA]">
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
                          className="px-2 py-1 rounded-[4px] bg-[#20232A] text-[11px] text-[#8F95A3] hover:text-white"
                        >
                          100%
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleLocalMutePeer(person.id)}
                          className={`px-2 py-1 rounded-[4px] text-[11px] font-medium ${
                            person.isLocallyMuted
                              ? 'bg-[#E5484D]/20 text-[#F87171]'
                              : 'bg-[#20232A] text-[#8F95A3] hover:text-[#F87171]'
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

          {/* Grouped Commercial Message Stream */}
          <div className="flex-1 overflow-y-auto px-5 py-3">
            <div className="pb-3 mb-2 border-b border-white/[0.05] flex items-center justify-between text-[11.5px] text-[#5A606D]">
              <span className="font-mono-code">
                {activeRoomName ? `${activeRoomName.toUpperCase()} · ` : ''}ROOM #{activeRoomCode} · OPUS 48KHZ P2P
              </span>
              <span>Tin nhắn chỉ tồn tại trong phiên thoại</span>
            </div>

            {messages.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-[12.5px] text-[#5A606D]">{t('chat.empty')}</p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {messages.map((msg, index) => {
                  if (msg.isSystem) {
                    return (
                      <div
                        key={msg.id}
                        className="py-1.5 flex items-center gap-2 text-[11.5px] font-mono-code text-[#5A606D]"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-white/15" />
                        <span>{msg.content}</span>
                        <span className="text-[#454A54]">{msg.timestamp}</span>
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
                      className={`group rounded-[5px] px-2 py-1 hover:bg-white/[0.02] transition-colors ${
                        isGrouped ? '' : 'mt-2.5 pt-1.5'
                      }`}
                    >
                      {!isGrouped ? (
                        <div className="flex items-start gap-2.5">
                          <img
                            src={msg.senderAvatar}
                            alt={msg.senderName}
                            className="w-7 h-7 rounded-[5px] object-cover mt-0.5 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-semibold text-[#ECEEF2]">
                                {msg.senderName}
                              </span>
                              {isMe && (
                                <span className="px-1.5 py-0.2 rounded-[3px] bg-[#2E6BE6]/15 text-[#60A5FA] text-[10px] font-medium">
                                  Bạn
                                </span>
                              )}
                              <span className="font-mono-code text-[11px] text-[#5A606D]">
                                {msg.timestamp}
                              </span>
                            </div>

                            {msg.content && (
                              <p className="text-[13px] leading-[1.48] text-[#DFE3EA] break-words whitespace-pre-wrap select-text mt-0.5">
                                {msg.content}
                              </p>
                            )}

                            {msg.imageUrl && (
                              <div className="relative inline-block mt-1.5 group/img rounded-[6px] overflow-hidden border border-white/[0.08] bg-[#121316]">
                                <img
                                  src={msg.imageUrl}
                                  alt="Attachment"
                                  onClick={() => setLightboxImage(msg.imageUrl!)}
                                  className="max-h-56 max-w-md object-cover cursor-pointer"
                                />
                                <button
                                  type="button"
                                  onClick={() => setLightboxImage(msg.imageUrl!)}
                                  className="absolute bottom-2 right-2 px-2 py-1 rounded-[4px] bg-[#0C0D0F]/90 border border-white/[0.1] text-[#ECEEF2] text-[11px] font-medium flex items-center gap-1 opacity-0 group-hover/img:opacity-100 transition-opacity"
                                >
                                  <ZoomIn className="w-3 h-3" /> Phóng to
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2.5">
                          <span className="w-7 text-right font-mono-code text-[10px] text-[#454A54] opacity-0 group-hover:opacity-100 select-none pt-0.5 shrink-0">
                            {msg.timestamp}
                          </span>
                          <div className="flex-1 min-w-0">
                            {msg.content && (
                              <p className="text-[13px] leading-[1.48] text-[#DFE3EA] break-words whitespace-pre-wrap select-text">
                                {msg.content}
                              </p>
                            )}
                            {msg.imageUrl && (
                              <div className="relative inline-block mt-1.5 group/img rounded-[6px] overflow-hidden border border-white/[0.08] bg-[#121316]">
                                <img
                                  src={msg.imageUrl}
                                  alt="Attachment"
                                  onClick={() => setLightboxImage(msg.imageUrl!)}
                                  className="max-h-56 max-w-md object-cover cursor-pointer"
                                />
                                <button
                                  type="button"
                                  onClick={() => setLightboxImage(msg.imageUrl!)}
                                  className="absolute bottom-2 right-2 px-2 py-1 rounded-[4px] bg-[#0C0D0F]/90 border border-white/[0.1] text-[#ECEEF2] text-[11px] font-medium flex items-center gap-1 opacity-0 group-hover/img:opacity-100 transition-opacity"
                                >
                                  <ZoomIn className="w-3 h-3" /> Phóng to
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
            className="px-4 pt-2.5 pb-2.5 border-t border-white/[0.07] bg-[#101114] space-y-1.5 shrink-0"
          >
            {pendingImage && (
              <div className="relative inline-block rounded-[6px] overflow-hidden border border-[#2E6BE6] bg-[#181A1F] p-1">
                <img
                  src={pendingImage}
                  alt="Preview"
                  className="h-14 w-auto rounded-[4px] object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  className="absolute top-1 right-1 p-0.5 rounded-[4px] bg-[#0C0D0F] text-white hover:bg-[#E5484D]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 bg-[#16181D] border border-white/[0.09] focus-within:border-[#2E6BE6] rounded-[6px] px-2.5 py-1.5 transition-colors">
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
                className="w-7 h-7 rounded-[4px] text-[#8F95A3] hover:text-[#ECEEF2] hover:bg-white/[0.05] flex items-center justify-center transition-colors shrink-0"
                title={t('chat.uploadImage')}
              >
                <ImagePlus className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onPaste={handlePaste}
                placeholder={`Nhắn tin trong phòng #${activeRoomCode} (Ctrl+V dán ảnh)...`}
                className="bg-transparent flex-1 text-[13px] text-[#ECEEF2] placeholder-[#5A606D] outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={!inputText.trim() && !pendingImage}
                className="h-7 px-3 rounded-[4px] bg-[#2E6BE6] hover:bg-[#2459C7] text-white text-[12px] font-medium flex items-center gap-1.5 disabled:opacity-35 transition-colors shrink-0"
              >
                <span>Gửi</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between px-0.5 text-[11px] text-[#5A606D]">
              <div>
                {speakingNames.length > 0 ? (
                  <span className="flex items-center gap-1.5 text-[#4ADE80] font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                    {speakingNames.join(', ')} đang nói
                  </span>
                ) : voiceInputMode === 'ptt' ? (
                  <span>
                    {isPttPressed
                      ? `Đang giữ [${pttKeyLabel}] — Đang truyền âm thanh`
                      : `Nhấn giữ [${pttKeyLabel}] để truyền giọng nói`}
                  </span>
                ) : (
                  <span>Tự động thu giọng (VAD) · Đã bật cổng lọc ồn</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onChangeVoiceInputMode(voiceInputMode === 'vad' ? 'ptt' : 'vad')}
                className="text-[#8F95A3] hover:text-[#ECEEF2] transition-colors"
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
              className="absolute -top-9 right-0 px-2.5 py-1 rounded-[5px] bg-[#181A1F] border border-white/[0.1] text-[#ECEEF2] text-[12px] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Đóng (ESC)
            </button>
            <img
              src={lightboxImage}
              alt="Preview"
              className="max-h-[85vh] max-w-full rounded-[8px] object-contain border border-white/10"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </main>
  );
};
