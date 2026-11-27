import React, { useState } from 'react';
import {
  AlertCircle,
  AudioWaveform,
  Crown,
  Headphones,
  HeadphoneOff,
  Keyboard,
  Mic,
  MicOff,
  MoreHorizontal,
  PhoneOff,
  PlusCircle,
  ShieldCheck,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import { Friend, NoiseSuppressionMode, VoiceInputMode } from '../types';
import { useLanguage } from '../i18n';

interface VoiceStageProps {
  inRoom: boolean;
  isHost: boolean;
  isConnecting: boolean;
  currentUser: Friend;
  participants: Friend[];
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
  onSetPeerVolume: (peerId: string, volume: number) => void;
  onToggleLocalMutePeer: (peerId: string) => void;
  onOpenProfileModal: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onCreateRoom: () => void;
  onJoinFriend: (code: string) => void;
  onLeaveRoom: () => void;
  roomNotification: string | null;
  onClearNotification: () => void;
}

const WAVEFORM_HEIGHTS = [30, 56, 84, 48, 95, 62, 88, 42, 74, 38, 60, 32];

export const VoiceStage: React.FC<VoiceStageProps> = ({
  inRoom,
  isHost,
  isConnecting,
  currentUser,
  participants,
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
  onSetPeerVolume,
  onToggleLocalMutePeer,
  onOpenProfileModal,
  onOpenSettings,
  onToggleMute,
  onToggleDeafen,
  onCreateRoom,
  onJoinFriend,
  onLeaveRoom,
  roomNotification,
  onClearNotification,
}) => {
  const { t } = useLanguage();
  const [lobbyCode, setLobbyCode] = useState('');
  const [volumeMenuPeerId, setVolumeMenuPeerId] = useState<string | null>(null);

  const allParticipants = [
    { ...currentUser, isSpeaking: isSpeaking && !isMuted, isMuted, isDeafened, isLocal: true },
    ...participants.map((p) => ({ ...p, isLocal: false })),
  ];

  const handleLobbyJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lobbyCode.trim() || isConnecting) return;
    onJoinFriend(lobbyCode.trim());
    setLobbyCode('');
  };

  const cycleNoiseMode = () => {
    const order: NoiseSuppressionMode[] = ['gtcrn', 'rnnoise', 'webrtc', 'off'];
    const idx = order.indexOf(noiseMode);
    onChangeNoiseMode(order[(idx + 1) % order.length]);
  };

  const noiseLabel = t(`stage.noiseMode.${activeNoiseEngine}`);

  return (
    <main
      onClick={() => setVolumeMenuPeerId(null)}
      className="flex-1 h-full bg-[#12151B] flex flex-col justify-between p-6 min-w-0 select-none overflow-hidden"
    >
      {/* Header */}
      <header className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-xl font-bold text-white tracking-tight truncate">
            {inRoom ? `Phòng #${activeRoomCode}` : 'Sảnh chờ Voxa'}
          </h1>
          {inRoom && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#34D399]/15 text-[#34D399] text-xs font-medium shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
              Live
            </span>
          )}
          <button
            type="button"
            onClick={cycleNoiseMode}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors shrink-0 ${
              activeNoiseEngine !== 'off'
                ? 'bg-[#222731] border-[#34D399]/40 text-[#34D399]'
                : 'bg-[#222731] border-[#2D3340] text-[#8B93A4]'
            }`}
            title={t('settings.aiDenoiseTitle')}
          >
            {noiseLabel}
          </button>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#222731] border border-[#2D3340] text-xs font-medium text-[#D1D5DB] shrink-0">
          <Users className="w-4 h-4 text-[#8B93A4]" />
          <span>{inRoom ? `${allParticipants.length} / 8` : '0 / 8'}</span>
        </div>
      </header>

      {/* Notification Banner */}
      {roomNotification && (
        <div className="mt-3 px-3.5 py-2 rounded-lg bg-[#222731] border border-[#F59E0B]/50 flex items-center justify-between text-[#FDE68A] text-xs shrink-0 animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <span>{roomNotification}</span>
          </div>
          <button
            type="button"
            onClick={onClearNotification}
            className="p-1 rounded hover:bg-[#2D3340] text-[#FDE68A]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Center Stage Content */}
      {!inRoom ? (
        <div className="flex-1 flex flex-col items-center justify-center py-4 min-h-0 overflow-y-auto">
          <div className="w-full max-w-2xl space-y-5">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-xl bg-[#222731] border border-[#2D3340] flex items-center justify-center text-[#34D399]">
                <AudioWaveform className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-white">{t('stage.heroTitle')}</h2>
              <p className="text-xs text-[#8B93A4] max-w-md mx-auto leading-relaxed">
                {t('stage.heroDesc')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#222731] border border-[#2D3340] rounded-xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="w-9 h-9 rounded-lg bg-[#1A1E26] border border-[#2D3340] text-[#34D399] flex items-center justify-center">
                    <Crown className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">{t('stage.createCardTitle')}</h3>
                  <p className="text-xs text-[#8B93A4] leading-relaxed">
                    {t('stage.createCardDesc')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCreateRoom}
                  disabled={isConnecting}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#5B8DEF] hover:bg-[#4B7DE0] text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{t('left.createRoom')}</span>
                </button>
              </div>

              <div className="bg-[#222731] border border-[#2D3340] rounded-xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="w-9 h-9 rounded-lg bg-[#1A1E26] border border-[#2D3340] text-[#5B8DEF] flex items-center justify-center">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">{t('stage.joinCardTitle')}</h3>
                  <p className="text-xs text-[#8B93A4] leading-relaxed">
                    {t('stage.joinCardDesc')}
                  </p>
                </div>
                <form
                  onSubmit={handleLobbyJoin}
                  className="flex items-center gap-2 bg-[#1A1E26] border border-[#2D3340] focus-within:border-[#5B8DEF] rounded-lg p-1"
                >
                  <input
                    type="text"
                    value={lobbyCode}
                    onChange={(e) => setLobbyCode(e.target.value.toUpperCase())}
                    placeholder={t('left.enterCodePlaceholder')}
                    disabled={isConnecting}
                    className="bg-transparent flex-1 text-xs text-white placeholder-[#7C8494] outline-none px-2 font-mono uppercase min-w-0"
                  />
                  <button
                    type="submit"
                    disabled={!lobbyCode.trim() || isConnecting}
                    className="px-3.5 py-1.5 rounded-md bg-[#5B8DEF] hover:bg-[#4B7DE0] text-white font-semibold text-xs transition-colors disabled:opacity-40 shrink-0"
                  >
                    {t('left.join')}
                  </button>
                </form>
              </div>
            </div>

            {/* Mic Test Strip */}
            <div className="bg-[#222731] border border-[#2D3340] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <Mic
                  className={`w-4 h-4 ${
                    isMuted ? 'text-[#EF4444]' : isSpeaking ? 'text-[#34D399]' : 'text-[#8B93A4]'
                  }`}
                />
                <span className="font-medium text-white">{t('stage.micCheckLabel')}</span>
              </div>

              <div className="flex-1 min-w-[140px] max-w-xs h-2 bg-[#1A1E26] rounded-full overflow-hidden border border-[#2D3340]">
                <div
                  className={`h-full transition-all duration-75 ${
                    isSpeaking && !isMuted ? 'bg-[#34D399]' : 'bg-[#5B8DEF]/50'
                  }`}
                  style={{ width: `${isMuted ? 0 : Math.min(100, audioLevel)}%` }}
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleMicMonitor}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                    micMonitorEnabled
                      ? 'bg-[#34D399]/15 border-[#34D399] text-[#34D399]'
                      : 'bg-[#1A1E26] border-[#2D3340] text-[#D1D5DB] hover:text-white'
                  }`}
                >
                  {micMonitorEnabled ? t('settings.micMonitorStop') : t('settings.micMonitor')}
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="px-2.5 py-1 rounded-lg bg-[#1A1E26] border border-[#2D3340] text-[11px] text-[#D1D5DB] hover:text-white"
                >
                  {t('dock.settings')}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Active 2x2 Voice Participant Grid */
        <div className="flex-1 flex flex-col items-center justify-center py-4 min-h-0 overflow-y-auto gap-4">
          <div
            className={`grid gap-4 w-full max-w-3xl ${
              allParticipants.length === 1
                ? 'grid-cols-1 max-w-sm'
                : 'grid-cols-2'
            }`}
          >
            {allParticipants.map((person) => {
              const speaking = !!person.isSpeaking && !person.isMuted;
              const isMenuOpen = volumeMenuPeerId === person.id;

              return (
                <div
                  key={person.id}
                  className={`bg-[#222731] rounded-xl p-5 flex flex-col items-center justify-between relative min-h-[210px] border transition-colors ${
                    speaking ? 'border-[#34D399]' : 'border-[#2D3340]'
                  }`}
                >
                  {/* Top Card Row */}
                  <div className="w-full flex items-center justify-between">
                    <div>
                      {!person.isLocal && person.pingMs != null ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#34D399] bg-[#1A1E26] border border-[#2D3340] px-2 py-0.5 rounded">
                          <Wifi className="w-3 h-3" /> {person.pingMs}ms
                        </span>
                      ) : person.isLocal && isHost ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#F59E0B] bg-[#1A1E26] border border-[#2D3340] px-2 py-0.5 rounded">
                          <Crown className="w-3 h-3" /> {t('app.roomHost')}
                        </span>
                      ) : null}
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (person.isLocal) {
                            onOpenProfileModal();
                          } else {
                            setVolumeMenuPeerId(isMenuOpen ? null : person.id);
                          }
                        }}
                        className="p-1 rounded-lg text-[#8B93A4] hover:text-white hover:bg-[#2D3340] transition-colors"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {!person.isLocal && isMenuOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-7 z-30 bg-[#222731] border border-[#3D4556] rounded-xl p-3 shadow-xl w-52 space-y-2.5 animate-fade-in"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-white">{t('left.userVolume')}</span>
                            <span className="font-mono text-[#5B8DEF]">
                              {person.isLocallyMuted ? t('left.muted') : `${person.volume ?? 100}%`}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={200}
                            step={5}
                            value={person.isLocallyMuted ? 0 : person.volume ?? 100}
                            onChange={(e) => onSetPeerVolume(person.id, Number(e.target.value))}
                            className="w-full accent-[#5B8DEF] cursor-pointer h-1.5"
                          />
                          <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[#2D3340]">
                            <button
                              type="button"
                              onClick={() => onSetPeerVolume(person.id, 100)}
                              className="px-2 py-1 rounded bg-[#1A1E26] text-[10px] text-[#D1D5DB] hover:text-white"
                            >
                              100%
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleLocalMutePeer(person.id)}
                              className={`px-2 py-1 rounded text-[10px] font-medium flex items-center gap-1 ${
                                person.isLocallyMuted
                                  ? 'bg-[#EF4444]/20 text-[#EF4444]'
                                  : 'bg-[#1A1E26] text-[#D1D5DB] hover:text-[#EF4444]'
                              }`}
                            >
                              {person.isLocallyMuted ? (
                                <>
                                  <Volume2 className="w-3 h-3" /> {t('left.unmuteForMe')}
                                </>
                              ) : (
                                <>
                                  <VolumeX className="w-3 h-3" /> {t('left.muteForMe')}
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Large Centered Avatar */}
                  <div className="relative my-2">
                    <img
                      src={person.avatar}
                      alt={person.name}
                      className={`w-20 h-20 rounded-full object-cover transition-colors ${
                        speaking
                          ? 'ring-2 ring-[#34D399] ring-offset-2 ring-offset-[#222731]'
                          : 'ring-1 ring-[#2D3340]'
                      }`}
                    />
                    {person.isMuted && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#EF4444] border-2 border-[#222731] flex items-center justify-center text-white">
                        <MicOff className="w-3.5 h-3.5" />
                      </span>
                    )}
                    {person.isDeafened && (
                      <span className="absolute -bottom-0.5 -left-0.5 w-6 h-6 rounded-full bg-[#F59E0B] border-2 border-[#222731] flex items-center justify-center text-[#12151B]">
                        <HeadphoneOff className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  {/* Name & State */}
                  <div className="text-center space-y-0.5">
                    <div className="text-sm font-semibold text-white truncate max-w-[180px]">
                      {person.name}
                    </div>
                    <div
                      className={`text-xs font-medium ${
                        person.isMuted
                          ? 'text-[#EF4444]'
                          : speaking
                          ? 'text-[#34D399]'
                          : 'text-[#8B93A4]'
                      }`}
                    >
                      {person.isMuted
                        ? t('left.muted')
                        : speaking
                        ? 'Speaking'
                        : t('left.listening')}
                    </div>
                  </div>

                  {/* Bottom Waveform Bars */}
                  <div className="h-5 flex items-end justify-center gap-1 mt-3">
                    {WAVEFORM_HEIGHTS.map((baseHeight, idx) => (
                      <span
                        key={idx}
                        className={`w-1 rounded-full transition-all duration-150 ${
                          speaking ? 'bg-[#34D399] animate-pulse' : 'bg-[#2D3340]'
                        }`}
                        style={{
                          height: speaking ? `${baseHeight}%` : '22%',
                          animationDelay: speaking ? `${idx * 65}ms` : '0ms',
                        }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {participants.length === 0 && (
            <div className="bg-[#222731] border border-[#2D3340] rounded-xl px-4 py-2.5 text-center max-w-md">
              <p className="text-xs text-[#D1D5DB]">
                {t('stage.waitingTitle', { code: activeRoomCode })} — {t('stage.waitingDesc')}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Bottom Floating Control Dock */}
      <div className="flex justify-center shrink-0 pt-2">
        <div className="bg-[#222731] border border-[#2D3340] rounded-xl px-5 py-3 flex items-center gap-6">
          {/* 1. Mute/Unmute Toggle Switch */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              className={`w-14 h-9 rounded-lg p-1 flex items-center transition-colors border ${
                !isMuted
                  ? 'bg-[#5B8DEF] border-[#5B8DEF] justify-end'
                  : 'bg-[#1A1E26] border-[#EF4444]/60 justify-start'
              }`}
              title={isMuted ? t('dock.micOn') : t('dock.micOff')}
            >
              <span
                className={`w-7 h-7 rounded-md flex items-center justify-center ${
                  !isMuted ? 'bg-white text-[#5B8DEF]' : 'bg-[#EF4444] text-white'
                }`}
              >
                {!isMuted ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              </span>
            </button>
            <span className="text-[10px] text-[#9CA3AF]">
              {!isMuted ? 'Mute/Unmute' : 'Muted'}
            </span>
          </div>

          {/* 2. Deafen */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleDeafen}
              className={`w-10 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                isDeafened
                  ? 'bg-[#EF4444]/15 border-[#EF4444]/60 text-[#EF4444]'
                  : 'bg-[#1A1E26] border-[#2D3340] text-[#D1D5DB] hover:text-white'
              }`}
              title={isDeafened ? t('dock.deafenOn') : t('dock.deafenOff')}
            >
              {isDeafened ? <HeadphoneOff className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
            </button>
            <span className="text-[10px] text-[#9CA3AF]">
              {isDeafened ? 'Deafened' : 'Deafen'}
            </span>
          </div>

          {/* 3. AI Noise Suppression Toggle */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={cycleNoiseMode}
              className={`w-10 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                noiseMode !== 'off'
                  ? 'bg-[#5B8DEF] border-[#5B8DEF] text-white'
                  : 'bg-[#1A1E26] border-[#2D3340] text-[#D1D5DB] hover:text-white'
              }`}
              title={noiseLabel}
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
            <span className="text-[10px] text-[#9CA3AF]">
              {noiseMode === 'off' ? 'Denoise Off' : noiseMode.toUpperCase()}
            </span>
          </div>

          {/* 4. VAD / Push-to-Talk Mode Switch */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeVoiceInputMode(voiceInputMode === 'vad' ? 'ptt' : 'vad')}
              className={`w-10 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                voiceInputMode === 'ptt'
                  ? isPttPressed
                    ? 'bg-[#34D399] border-[#34D399] text-[#12151B]'
                    : 'bg-[#5B8DEF] border-[#5B8DEF] text-white'
                  : 'bg-[#1A1E26] border-[#2D3340] text-[#D1D5DB] hover:text-white'
              }`}
              title={
                voiceInputMode === 'ptt'
                  ? t('dock.pttHold', { key: pttKeyLabel })
                  : t('settings.vadTitle')
              }
            >
              <Keyboard className="w-4 h-4" />
            </button>
            <span className="text-[10px] text-[#9CA3AF]">
              {voiceInputMode === 'ptt' ? `PTT [${pttKeyLabel}]` : 'Auto Mic'}
            </span>
          </div>

          {/* 5. Leave Room */}
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={inRoom ? onLeaveRoom : onCreateRoom}
              disabled={!inRoom && isConnecting}
              className={`w-12 h-9 rounded-lg flex items-center justify-center transition-colors ${
                inRoom
                  ? 'bg-[#EF4444] hover:bg-[#DC2626] text-white'
                  : 'bg-[#34D399] hover:bg-[#2EC28C] text-[#12151B]'
              }`}
            >
              {inRoom ? <PhoneOff className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
            </button>
            <span className={`text-[10px] font-medium ${inRoom ? 'text-[#EF4444]' : 'text-[#34D399]'}`}>
              {inRoom ? 'Leave Room' : 'New Room'}
            </span>
          </div>
        </div>
      </div>
    </main>
  );
};
