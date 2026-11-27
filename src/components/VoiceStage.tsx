import React, { useState, useRef, useEffect } from 'react';
import {
  AlertCircle,
  AudioWaveform,
  Crown,
  Headphones,
  HeadphoneOff,
  ImagePlus,
  Keyboard,
  LayoutGrid,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Plus,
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
  currentUser: Friend;
  participants: Friend[];
  messages: Message[];
  onSendMessage: (text: string, imageUrl?: string) => void;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
  audioLevel: number;
  activeRoomCode: string;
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
  onCreateRoom: () => void;
  onLeaveRoom: () => void;
  roomNotification: string | null;
  onClearNotification: () => void;
  activeNav: 'chat' | 'members' | 'audio';
  onChangeNav: (nav: 'chat' | 'members' | 'audio') => void;
}

export const VoiceStage: React.FC<VoiceStageProps> = ({
  inRoom,
  isHost,
  isConnecting,
  currentUser,
  participants,
  messages,
  onSendMessage,
  isMuted,
  isDeafened,
  isSpeaking,
  audioLevel,
  activeRoomCode,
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
  onCreateRoom,
  onLeaveRoom,
  roomNotification,
  onClearNotification,
  activeNav,
  onChangeNav,
}) => {
  const { t } = useLanguage();
  const [inputText, setInputText] = useState('');
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [volumePeerId, setVolumePeerId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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

  const noiseLabel = t(`stage.noiseMode.${activeNoiseEngine}`);

  return (
    <main
      onClick={() => setVolumePeerId(null)}
      className="flex-1 h-full bg-[#13141A] flex flex-col min-w-0 select-none overflow-hidden"
    >
      {/* Top Room Header */}
      <header className="h-[74px] px-6 border-b border-white/[0.06] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#5B61F6]/20 border border-[#5B61F6]/35 flex items-center justify-center text-[#818CF8] shrink-0">
            <AudioWaveform className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[16px] font-bold text-white truncate">
                {inRoom ? `Phòng #${activeRoomCode}` : 'Voxa — Voice & Chat'}
              </h2>
              {inRoom && (
                <span className="px-2 py-0.5 rounded-md bg-[#5B61F6] text-white text-[11px] font-bold tracking-wide shrink-0">
                  LIVE
                </span>
              )}
            </div>
            <p className="text-[13px] text-[#8E92A4] truncate mt-0.5">
              {inRoom ? (
                <>
                  {allParticipants.length} thành viên ·{' '}
                  <span className="text-[#34D399] font-medium">{noiseLabel}</span>
                </>
              ) : (
                <>
                  Sẵn sàng kết nối ·{' '}
                  <span className="text-[#34D399] font-medium">{noiseLabel}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right Header Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
              !isMuted
                ? 'bg-[#5B61F6] border-[#5B61F6] text-white'
                : 'bg-[#1E1F29] border-[#EF4444]/60 text-[#EF4444]'
            }`}
            title={isMuted ? t('dock.micOn') : t('dock.micOff')}
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleDeafen}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
              isDeafened
                ? 'bg-[#EF4444]/15 border-[#EF4444]/60 text-[#EF4444]'
                : 'bg-[#1E1F29] border-white/[0.08] text-[#D1D5DB] hover:text-white'
            }`}
            title={isDeafened ? t('dock.deafenOn') : t('dock.deafenOff')}
          >
            {isDeafened ? <HeadphoneOff className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
          </button>

          {inRoom && (
            <button
              type="button"
              onClick={() => onChangeNav(activeNav === 'members' ? 'chat' : 'members')}
              className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                activeNav === 'members'
                  ? 'bg-[#5B61F6] border-[#5B61F6] text-white'
                  : 'bg-[#1E1F29] border-white/[0.08] text-[#D1D5DB] hover:text-white'
              }`}
              title={activeNav === 'members' ? 'Chuyển sang Chat' : 'Xem lưới thành viên & Âm lượng'}
            >
              {activeNav === 'members' ? (
                <MessageSquare className="w-4 h-4" />
              ) : (
                <LayoutGrid className="w-4 h-4" />
              )}
            </button>
          )}

          {inRoom && (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="h-10 px-3.5 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white font-semibold text-[13px] flex items-center gap-1.5 transition-colors"
              title={isHost ? t('left.endRoom') : t('left.leaveRoom')}
            >
              <PhoneOff className="w-4 h-4" />
              <span>{isHost ? t('left.endRoom') : t('left.leaveRoom')}</span>
            </button>
          )}
        </div>
      </header>

      {/* Dismissible Notification */}
      {roomNotification && (
        <div className="mx-6 mt-4 px-4 py-2.5 rounded-xl bg-[#1E1F29] border border-[#F59E0B]/40 flex items-center justify-between text-[#FDE68A] text-[13px] shrink-0">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <span>{roomNotification}</span>
          </div>
          <button
            type="button"
            onClick={onClearNotification}
            className="p-1 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* VIEW A: Audio Check Tab or Lobby when not in room */}
      {(!inRoom && activeNav !== 'audio') ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8">
          <div className="max-w-md w-full text-center space-y-6">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#1E1F29] border border-white/[0.08] flex items-center justify-center text-[#5B61F6]">
              <AudioWaveform className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h1 className="text-[22px] font-bold text-white tracking-tight">
                Sẵn sàng trò chuyện
              </h1>
              <p className="text-[14px] text-[#8E92A4] leading-relaxed">
                Tạo phòng thoại riêng chỉ với 1 chạm hoặc nhập mã phòng từ bạn bè ở cột bên trái để bắt đầu.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onCreateRoom}
                disabled={isConnecting}
                className="px-5 py-3 rounded-xl bg-[#5B61F6] hover:bg-[#4F55E6] text-white font-semibold text-[14px] flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo phòng thoại mới</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onChangeNav('audio');
                  onStartMicCheck();
                }}
                className="px-4 py-3 rounded-xl bg-[#1E1F29] hover:bg-[#262835] border border-white/[0.08] text-[#E5E7EB] font-semibold text-[14px] flex items-center gap-2 transition-colors"
              >
                <Mic className="w-4 h-4 text-[#34D399]" />
                <span>Thử Micro</span>
              </button>
            </div>
          </div>
        </div>
      ) : activeNav === 'audio' ? (
        /* Audio & Noise Isolation Check View */
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center">
          <div className="w-full max-w-xl bg-[#1B1C24] border border-white/[0.07] rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[17px] font-bold text-white">Kiểm tra Micro &amp; Lọc ồn AI</h3>
                <p className="text-[13px] text-[#8E92A4] mt-0.5">
                  Nghe thử giọng nói sau khi tách tạp âm và chọn chế độ phù hợp.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenSettings}
                className="px-3.5 py-2 rounded-xl bg-[#242530] hover:bg-[#2E303E] text-[13px] font-semibold text-white flex items-center gap-1.5"
              >
                <Settings className="w-4 h-4" /> Nâng cao
              </button>
            </div>

            {/* Live Level Meter */}
            <div className="bg-[#13141A] border border-white/[0.06] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-white flex items-center gap-2">
                  <Mic className={`w-4 h-4 ${isSpeaking && !isMuted ? 'text-[#34D399]' : 'text-[#8E92A4]'}`} />
                  Mức thu âm trực tiếp
                </span>
                <span className={isSpeaking && !isMuted ? 'text-[#34D399] font-semibold' : 'text-[#8E92A4]'}>
                  {isMuted ? 'Đang tắt mic' : isSpeaking ? 'Đang thu giọng' : 'Im lặng'}
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#242530] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    isSpeaking && !isMuted ? 'bg-[#34D399]' : 'bg-[#5B61F6]/60'
                  }`}
                  style={{ width: `${isMuted ? 0 : Math.min(100, audioLevel)}%` }}
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onStartMicCheck();
                    onToggleMicMonitor();
                  }}
                  className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-colors ${
                    micMonitorEnabled
                      ? 'bg-[#34D399] text-[#0F172A]'
                      : 'bg-[#5B61F6] hover:bg-[#4F55E6] text-white'
                  }`}
                >
                  {micMonitorEnabled ? t('settings.micMonitorStop') : t('settings.micMonitor')}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeVoiceInputMode(voiceInputMode === 'vad' ? 'ptt' : 'vad')}
                  className="px-3.5 py-2 rounded-xl bg-[#242530] hover:bg-[#2E303E] text-[13px] font-medium text-[#D1D5DB] flex items-center gap-2"
                >
                  <Keyboard className="w-4 h-4 text-[#5B61F6]" />
                  {voiceInputMode === 'ptt' ? `Nhấn giữ [${pttKeyLabel}]` : 'Tự động thu giọng (VAD)'}
                </button>
              </div>
            </div>

            {/* Denoise Mode Quick Pick */}
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'gtcrn', title: 'AI GTCRN', desc: 'Tách giọng mạnh, cắt ồn quạt & phím' },
                  { id: 'rnnoise', title: 'AI RNNoise SIMD', desc: 'Siêu nhẹ CPU, giọng tự nhiên' },
                  { id: 'webrtc', title: 'Chuẩn WebRTC', desc: 'Bộ lọc mặc định Windows' },
                  { id: 'off', title: 'Tắt lọc ồn', desc: 'Giữ nguyên âm thanh gốc' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeNoiseMode(item.id)}
                  className={`p-3.5 rounded-xl border text-left transition-colors ${
                    noiseMode === item.id
                      ? 'bg-[#5B61F6]/15 border-[#5B61F6] text-white'
                      : 'bg-[#13141A] border-white/[0.06] text-[#D1D5DB] hover:border-white/20'
                  }`}
                >
                  <div className="text-[13.5px] font-semibold">{item.title}</div>
                  <div className="text-[12px] text-[#8E92A4] mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>

            {inRoom && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onChangeNav('chat')}
                  className="px-4 py-2 rounded-xl bg-[#5B61F6] text-white text-[13px] font-semibold"
                >
                  Quay lại phòng chat
                </button>
              </div>
            )}
          </div>
        </div>
      ) : activeNav === 'members' ? (
        /* Large 2x2 Voice Grid + Volume Sliders */
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center gap-6">
          <div
            className={`grid gap-4 w-full max-w-3xl ${
              allParticipants.length === 1 ? 'grid-cols-1 max-w-sm' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {allParticipants.map((person) => {
              const speaking = !!person.isSpeaking && !person.isMuted;
              return (
                <div
                  key={person.id}
                  className={`bg-[#1B1C24] rounded-2xl p-5 border flex flex-col justify-between gap-4 transition-colors ${
                    speaking ? 'border-[#34D399]' : 'border-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative shrink-0">
                        <img
                          src={person.avatar}
                          alt={person.name}
                          className={`w-14 h-14 rounded-full object-cover ${
                            speaking ? 'ring-2 ring-[#34D399]' : ''
                          }`}
                        />
                        {person.isMuted && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#EF4444] border-2 border-[#1B1C24] flex items-center justify-center text-white">
                            <MicOff className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[15px] font-bold text-white truncate">
                            {person.name}
                          </span>
                          {person.isHost && <Crown className="w-4 h-4 text-[#F59E0B] shrink-0" />}
                        </div>
                        <div
                          className={`text-[13px] ${
                            person.isMuted
                              ? 'text-[#EF4444]'
                              : speaking
                              ? 'text-[#34D399] font-medium'
                              : 'text-[#8E92A4]'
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
                      <span className="text-[12px] font-medium text-[#34D399] bg-[#13141A] px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <Wifi className="w-3.5 h-3.5" /> {person.pingMs} ms
                      </span>
                    )}
                  </div>

                  {!person.isLocal && (
                    <div className="flex items-center gap-3 pt-2 border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => onToggleLocalMutePeer(person.id)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          person.isLocallyMuted
                            ? 'text-[#EF4444] bg-[#EF4444]/15'
                            : 'text-[#8E92A4] hover:text-white'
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
                        className="flex-1 h-1.5 bg-[#262835] rounded-lg cursor-pointer accent-[#5B61F6]"
                      />
                      <span className="text-[12.5px] text-[#D1D5DB] w-11 text-right font-medium">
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
        /* DEFAULT IN-ROOM VIEW: Compact Voice Strip + Clean Image-2 Style Chat Feed */
        <>
          {/* Compact Voice Participants Strip */}
          <div className="px-6 py-3 border-b border-white/[0.06] bg-[#16171E]/60 flex items-center gap-2.5 overflow-x-auto shrink-0">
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
                    className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border text-left transition-colors ${
                      speaking
                        ? 'bg-[#34D399]/10 border-[#34D399]/60'
                        : 'bg-[#1E1F29] border-white/[0.07] hover:border-white/20'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={person.avatar}
                        alt={person.name}
                        className={`w-7 h-7 rounded-full object-cover ${
                          speaking ? 'ring-2 ring-[#34D399]' : ''
                        }`}
                      />
                      {person.isMuted && (
                        <MicOff className="w-3 h-3 text-[#EF4444] absolute -bottom-0.5 -right-0.5 bg-[#1E1F29] rounded-full p-0.5" />
                      )}
                    </div>
                    <span className="text-[13px] font-semibold text-white max-w-[110px] truncate">
                      {person.name}
                    </span>
                    {!person.isLocal && (
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#8E92A4]" />
                    )}
                  </button>

                  {!person.isLocal && menuOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute left-0 top-12 z-30 w-56 bg-[#1E1F29] border border-white/[0.12] rounded-2xl p-3.5 shadow-xl space-y-2.5 animate-fade-in"
                    >
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-semibold text-white">Âm lượng {person.name}</span>
                        <span className="font-semibold text-[#5EEAD4]">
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
                        className="w-full h-1.5 bg-[#2A2C3B] rounded-lg cursor-pointer accent-[#5B61F6]"
                      />
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => onSetPeerVolume(person.id, 100)}
                          className="px-2.5 py-1 rounded-lg bg-[#262835] text-[12px] text-[#D1D5DB] hover:text-white"
                        >
                          Mặc định 100%
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleLocalMutePeer(person.id)}
                          className={`px-2.5 py-1 rounded-lg text-[12px] font-medium ${
                            person.isLocallyMuted
                              ? 'bg-[#EF4444]/20 text-[#EF4444]'
                              : 'bg-[#262835] text-[#D1D5DB] hover:text-[#EF4444]'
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

            <button
              type="button"
              onClick={cycleNoiseMode}
              className="ml-auto px-3 py-1.5 rounded-xl bg-[#1E1F29] border border-white/[0.07] text-[12.5px] font-medium text-[#8E92A4] hover:text-white flex items-center gap-1.5 shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
              <span>{noiseLabel}</span>
            </button>
          </div>

          {/* Main Chat Feed */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            <div className="flex justify-center">
              <span className="px-3.5 py-1 rounded-full bg-[#1E1F29] text-[#8E92A4] text-[12px] font-medium">
                Phòng #{activeRoomCode} · Kết nối P2P Opus 48kHz
              </span>
            </div>

            {messages.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-[14px] text-[#8E92A4]">
                  {t('chat.empty')}
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.isSystem) {
                  return (
                    <div key={msg.id} className="flex justify-center">
                      <span className="px-3.5 py-1 rounded-full bg-[#1E1F29] text-[#8E92A4] text-[12px]">
                        {msg.content} · {msg.timestamp}
                      </span>
                    </div>
                  );
                }

                const isMe = msg.senderId === currentUser.id;
                if (isMe) {
                  return (
                    <div key={msg.id} className="flex flex-col items-end space-y-1.5">
                      <div className="flex items-center gap-2 text-[12.5px] text-[#8E92A4]">
                        <span>{msg.timestamp}</span>
                        <span>·</span>
                        <span className="font-semibold text-white">Bạn</span>
                        <img
                          src={msg.senderAvatar}
                          alt={msg.senderName}
                          className="w-6 h-6 rounded-full object-cover"
                        />
                      </div>

                      {msg.imageUrl && (
                        <div className="relative group max-w-sm rounded-2xl overflow-hidden border border-white/[0.08] bg-[#1E1F29]">
                          <img
                            src={msg.imageUrl}
                            alt="Attachment"
                            onClick={() => setLightboxImage(msg.imageUrl!)}
                            className="max-h-60 object-cover cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() => setLightboxImage(msg.imageUrl!)}
                            className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-[#13141A]/85 text-white text-[12px] font-medium flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <ZoomIn className="w-3.5 h-3.5" /> Xem ảnh
                          </button>
                        </div>
                      )}

                      {msg.content && (
                        <div className="max-w-lg bg-[#5EEAD4] text-[#0F172A] rounded-2xl rounded-tr-sm px-4 py-2.5 text-[14px] font-medium leading-relaxed break-words whitespace-pre-wrap select-text">
                          {msg.content}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex flex-col items-start space-y-1.5">
                    <div className="flex items-center gap-2 text-[12.5px] text-[#8E92A4]">
                      <img
                        src={msg.senderAvatar}
                        alt={msg.senderName}
                        className="w-6 h-6 rounded-full object-cover"
                      />
                      <span className="font-semibold text-white">{msg.senderName}</span>
                      <span>·</span>
                      <span>{msg.timestamp}</span>
                    </div>

                    {msg.imageUrl && (
                      <div className="relative group max-w-sm rounded-2xl overflow-hidden border border-white/[0.08] bg-[#1E1F29] ml-8">
                        <img
                          src={msg.imageUrl}
                          alt="Attachment"
                          onClick={() => setLightboxImage(msg.imageUrl!)}
                          className="max-h-60 object-cover cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => setLightboxImage(msg.imageUrl!)}
                          className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-[#13141A]/85 text-white text-[12px] font-medium flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <ZoomIn className="w-3.5 h-3.5" /> Xem ảnh
                        </button>
                      </div>
                    )}

                    {msg.content && (
                      <div className="ml-8 max-w-lg bg-[#1F212B] text-[#F3F4F6] border border-white/[0.06] rounded-2xl rounded-tl-sm px-4 py-2.5 text-[14px] leading-relaxed break-words whitespace-pre-wrap select-text">
                        {msg.content}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Composer */}
          <form
            onSubmit={handleSubmitChat}
            className="px-6 pt-3 pb-4 border-t border-white/[0.06] bg-[#13141A] space-y-2 shrink-0"
          >
            {pendingImage && (
              <div className="relative inline-block rounded-xl overflow-hidden border border-[#5B61F6] bg-[#1E1F29] p-1">
                <img src={pendingImage} alt="Preview" className="h-16 w-auto rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  className="absolute top-1.5 right-1.5 p-1 rounded-full bg-[#13141A] text-white hover:bg-[#EF4444]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2.5 bg-[#1E1F29] border border-white/[0.07] focus-within:border-[#5B61F6] rounded-2xl px-4 py-2 transition-colors">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onPaste={handlePaste}
                placeholder="Nhập tin nhắn hoặc dán ảnh (Ctrl+V)..."
                className="bg-transparent flex-1 text-[14px] text-white placeholder-[#7B7F94] outline-none min-w-0"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 rounded-xl text-[#8E92A4] hover:text-white hover:bg-white/[0.05] transition-colors"
                title={t('chat.uploadImage')}
              >
                <ImagePlus className="w-5 h-5" />
              </button>
              <button
                type="submit"
                disabled={!inputText.trim() && !pendingImage}
                className="w-10 h-10 rounded-xl bg-[#5B61F6] hover:bg-[#4F55E6] text-white flex items-center justify-center disabled:opacity-40 transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between px-1 text-[12px] text-[#7B7F94]">
              <div className="flex items-center gap-2">
                {speakingNames.length > 0 ? (
                  <span className="flex items-center gap-1.5 text-[#34D399] font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#34D399] animate-pulse" />
                    {speakingNames.join(', ')} đang nói...
                  </span>
                ) : voiceInputMode === 'ptt' ? (
                  <span>
                    {isPttPressed
                      ? `Đang giữ [${pttKeyLabel}] — Đang truyền giọng`
                      : `Chế độ Nhấn để nói: giữ phím [${pttKeyLabel}]`}
                  </span>
                ) : (
                  <span>Đang bật tự động thu giọng (VAD)</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onChangeVoiceInputMode(voiceInputMode === 'vad' ? 'ptt' : 'vad')}
                className="text-[#8E92A4] hover:text-white transition-colors"
              >
                Đổi sang {voiceInputMode === 'vad' ? 'Nhấn để nói' : 'Tự động (VAD)'}
              </button>
            </div>
          </form>
        </>
      )}

      {lightboxImage && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-6"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 p-2 rounded-xl bg-[#1E1F29] text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxImage}
              alt="Preview"
              className="max-h-[85vh] max-w-full rounded-2xl object-contain border border-white/10"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </main>
  );
};
