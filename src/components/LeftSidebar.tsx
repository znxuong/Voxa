import React, { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Hash,
  Lock,
  MicOff,
  Plus,
  Search,
  Settings,
  Shield,
  Unlock,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { Friend, RecentRoom } from '../types';
import { useLanguage } from '../i18n';
import { BrandLogo } from './BrandLogo';

interface LeftSidebarProps {
  currentUser: Friend;
  inRoom: boolean;
  isHost: boolean;
  isConnecting: boolean;
  activeRoomCode: string;
  connectionStatus: string;
  connectedFriends: Friend[];
  recentRooms: RecentRoom[];
  requireApproval: boolean;
  onToggleRequireApproval: (val: boolean) => void;
  pendingJoinRequests: { peerId: string; user: Friend }[];
  onAcceptJoinRequest: (peerId: string) => void;
  onRejectJoinRequest: (peerId: string) => void;
  onCreateRoom: () => void;
  onJoinFriend: (code: string) => void;
  onKickPeer: (peerId: string) => void;
  onRemoteMutePeer: (peerId: string) => void;
  isMuted: boolean;
  isSpeaking: boolean;
  onOpenSettings: () => void;
  onOpenProfileModal: () => void;
  realRamUsageMb: number;
  showRamBadge: boolean;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  currentUser,
  inRoom,
  isHost,
  isConnecting,
  activeRoomCode,
  connectionStatus,
  connectedFriends,
  recentRooms,
  requireApproval,
  onToggleRequireApproval,
  pendingJoinRequests,
  onAcceptJoinRequest,
  onRejectJoinRequest,
  onCreateRoom,
  onJoinFriend,
  onKickPeer,
  onRemoteMutePeer,
  isMuted,
  isSpeaking,
  onOpenSettings,
  onOpenProfileModal,
  realRamUsageMb,
  showRamBadge,
}) => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  const query = searchQuery.trim().toLowerCase();
  const filteredRecent = recentRooms.filter((r) =>
    r.code.toLowerCase().includes(query)
  );
  const allMembers = [
    { ...currentUser, isSpeaking: isSpeaking && !isMuted, isMuted, isLocal: true },
    ...connectedFriends.map((f) => ({ ...f, isLocal: false })),
  ].filter((m) => m.name.toLowerCase().includes(query));

  const handleCopy = () => {
    if (!activeRoomCode) return;
    navigator.clipboard.writeText(activeRoomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim() || isConnecting) return;
    onJoinFriend(roomCodeInput.trim());
    setRoomCodeInput('');
  };

  return (
    <aside className="w-[252px] h-full bg-[#121316] border-r border-white/[0.07] flex flex-col justify-between shrink-0 select-none">
      <div className="flex flex-col flex-1 min-h-0">
        {/* Top Brand Row */}
        <div className="h-[44px] px-3 border-b border-white/[0.07] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo size={20} className="shrink-0" />
            <span className="text-[13px] font-semibold tracking-tight text-[#ECEEF2]">
              Voxa
            </span>
          </div>
          <span
            className={`px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-medium ${
              inRoom
                ? 'bg-[#22C55E]/15 text-[#4ADE80]'
                : isConnecting
                ? 'bg-[#E5A00D]/15 text-[#FBBF24]'
                : 'bg-white/[0.05] text-[#8F95A3]'
            }`}
          >
            {inRoom ? 'Live' : isConnecting ? 'Đang nối' : t('app.lobbyMode')}
          </span>
        </div>

        {/* Room Create / Join or Active Room Box */}
        <div className="p-2.5 border-b border-white/[0.06] space-y-2 shrink-0">
          {inRoom ? (
            <div className="rounded-[6px] bg-[#181A1F] border border-white/[0.08] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10.5px] text-[#8F95A3]">{t('left.activeRoom')}</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] shrink-0" />
                    <span className="font-mono-code text-[13px] font-semibold text-white tracking-wide truncate">
                      #{activeRoomCode}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="h-6 px-2 rounded-[4px] bg-[#20232A] hover:bg-[#2A2E37] border border-white/[0.08] text-[11px] font-medium text-[#ECEEF2] flex items-center gap-1 transition-colors shrink-0"
                  title={t('left.copyCode')}
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-[#22C55E]" />
                      <span>{t('left.copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-[#8F95A3]" />
                      <span>Chép</span>
                    </>
                  )}
                </button>
              </div>

              {isHost && (
                <button
                  type="button"
                  onClick={() => onToggleRequireApproval(!requireApproval)}
                  className="w-full pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11.5px] text-[#8F95A3] hover:text-[#ECEEF2] transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    {requireApproval ? (
                      <Lock className="w-3.5 h-3.5 text-[#E5A00D]" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5 text-[#22C55E]" />
                    )}
                    {t('left.requireApproval')}
                  </span>
                  <span
                    className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                      requireApproval ? 'bg-[#E5A00D] justify-end' : 'bg-[#262A34] justify-start'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-white" />
                  </span>
                </button>
              )}

              {isHost && pendingJoinRequests.length > 0 && (
                <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
                  <div className="text-[10.5px] font-semibold text-[#E5A00D] flex items-center gap-1">
                    <Shield className="w-3 h-3" /> {t('left.pendingRequests')} ({pendingJoinRequests.length})
                  </div>
                  {pendingJoinRequests.map((req) => (
                    <div
                      key={req.peerId}
                      className="flex items-center justify-between px-2 py-1.5 rounded-[5px] bg-[#121316] border border-[#E5A00D]/30"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={req.user.avatar}
                          alt={req.user.name}
                          className="w-5 h-5 rounded-full object-cover shrink-0"
                        />
                        <span className="text-[12px] font-medium text-white truncate">
                          {req.user.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onAcceptJoinRequest(req.peerId)}
                          className="p-1 rounded-[4px] bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E] hover:text-[#0C0D0F]"
                          title={t('left.accept')}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectJoinRequest(req.peerId)}
                          className="p-1 rounded-[4px] bg-[#E5484D]/15 text-[#E5484D] hover:bg-[#E5484D] hover:text-white"
                          title={t('left.reject')}
                        >
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={onCreateRoom}
                disabled={isConnecting}
                className="w-full h-8 rounded-[6px] bg-[#2E6BE6] hover:bg-[#2459C7] text-white text-[12.5px] font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isConnecting ? connectionStatus : t('left.createRoom')}</span>
              </button>

              <form onSubmit={handleJoinSubmit}>
                <div className="h-8 flex items-center gap-1.5 bg-[#0C0D0F] border border-white/[0.08] focus-within:border-[#2E6BE6] rounded-[6px] pl-2.5 pr-1 transition-colors">
                  <Hash className="w-3.5 h-3.5 text-[#5A606D] shrink-0" />
                  <input
                    type="text"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value)}
                    placeholder={t('left.enterCodePlaceholder')}
                    disabled={isConnecting}
                    className="bg-transparent flex-1 font-mono-code text-[12px] text-[#ECEEF2] placeholder-[#5A606D] outline-none min-w-0 uppercase"
                  />
                  <button
                    type="submit"
                    disabled={!roomCodeInput.trim() || isConnecting}
                    className="h-6 px-2.5 rounded-[4px] bg-[#1D2027] hover:bg-[#272B34] text-[11.5px] font-medium text-[#ECEEF2] disabled:opacity-35 transition-colors shrink-0"
                  >
                    Vào
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Scrollable Directory (Roster + Recent Rooms) */}
        <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3.5">
          {(inRoom || recentRooms.length > 2) && (
            <div className="px-0.5">
              <div className="h-7 flex items-center gap-1.5 bg-[#0C0D0F]/70 border border-white/[0.06] focus-within:border-white/[0.15] rounded-[5px] px-2">
                <Search className="w-3 h-3 text-[#5A606D] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Lọc nhanh..."
                  className="bg-transparent flex-1 text-[11.5px] text-[#ECEEF2] placeholder-[#5A606D] outline-none min-w-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[#5A606D] hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Active Room Roster */}
          {inRoom && (
            <div className="space-y-0.5">
              <div className="px-1.5 pb-1 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5A606D]">
                <span>{t('left.participants')}</span>
                <span className="font-mono-code">{allMembers.length}/8</span>
              </div>
              {allMembers.map((member) => {
                const speaking = !!member.isSpeaking && !member.isMuted;
                return (
                  <div
                    key={member.id}
                    className={`group relative flex items-center justify-between px-2 py-1.5 rounded-[5px] transition-colors ${
                      speaking ? 'bg-[#1A241E]' : 'hover:bg-[#191B20]'
                    }`}
                  >
                    {speaking && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-[#22C55E]" />
                    )}

                    <div className="flex items-center gap-2 min-w-0">
                      <div className="relative shrink-0">
                        <img
                          src={member.avatar}
                          alt={member.name}
                          className={`w-6 h-6 rounded-full object-cover ${
                            speaking ? 'ring-1.5 ring-[#22C55E]' : ''
                          }`}
                        />
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-[#121316] ${
                            member.isMuted ? 'bg-[#E5484D]' : 'bg-[#22C55E]'
                          }`}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-[12.5px] font-medium text-[#ECEEF2] truncate max-w-[115px]">
                            {member.name}
                          </span>
                          {member.isHost && <Crown className="w-3 h-3 text-[#E5A00D] shrink-0" />}
                        </div>
                        <div
                          className={`text-[10.5px] leading-tight truncate ${
                            member.isMuted
                              ? 'text-[#E5484D]'
                              : speaking
                              ? 'text-[#4ADE80]'
                              : 'text-[#5A606D]'
                          }`}
                        >
                          {member.isMuted
                            ? t('left.muted')
                            : speaking
                            ? t('left.speaking')
                            : member.isLocal
                            ? t('left.you')
                            : t('left.listening')}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!member.isLocal && member.pingMs != null && (
                        <span className="font-mono-code text-[10.5px] text-[#4ADE80] group-hover:hidden">
                          {member.pingMs}ms
                        </span>
                      )}

                      {!member.isLocal && isHost && (
                        <div className="hidden group-hover:flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => onRemoteMutePeer(member.id)}
                            className="p-1 rounded-[4px] text-[#8F95A3] hover:text-[#E5A00D] hover:bg-white/[0.06]"
                            title={t('left.remoteMute')}
                          >
                            <MicOff className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onKickPeer(member.id)}
                            className="p-1 rounded-[4px] text-[#8F95A3] hover:text-[#E5484D] hover:bg-white/[0.06]"
                            title={t('left.kick')}
                          >
                            <UserX className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Recent Rooms */}
          <div className="space-y-0.5">
            <div className="px-1.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5A606D]">
              {t('left.recentRooms')}
            </div>
            {filteredRecent.length === 0 ? (
              <p className="px-2 py-1.5 text-[11.5px] text-[#5A606D]">
                Chưa có phòng gần đây.
              </p>
            ) : (
              filteredRecent.map((room) => {
                const active = inRoom && activeRoomCode === room.code;
                return (
                  <button
                    key={room.code}
                    type="button"
                    disabled={active || isConnecting}
                    onClick={() => onJoinFriend(room.code)}
                    className={`group w-full h-8 flex items-center justify-between px-2 rounded-[5px] text-left transition-colors ${
                      active
                        ? 'bg-[#1D2027] text-white'
                        : 'hover:bg-[#181A1F] text-[#8F95A3] hover:text-[#ECEEF2]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Hash
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'text-[#2E6BE6]' : 'text-[#5A606D]'
                        }`}
                      />
                      <span className="font-mono-code text-[12px] font-medium truncate">
                        {room.code}
                      </span>
                    </div>
                    {active ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] shrink-0" />
                    ) : (
                      <span className="text-[10.5px] text-[#5A606D] opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        Vào
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Pinned Profile & Micro Telemetry Footer */}
      <div className="px-2.5 py-2 border-t border-white/[0.07] bg-[#0F1013] shrink-0">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenProfileModal}
            className="flex items-center gap-2 min-w-0 flex-1 text-left rounded-[5px] p-1 -m-1 hover:bg-white/[0.04] transition-colors"
            title={t('dock.profile')}
          >
            <div className="relative shrink-0">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className={`w-7 h-7 rounded-full object-cover ${
                  isSpeaking && !isMuted ? 'ring-1.5 ring-[#22C55E]' : ''
                }`}
              />
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0F1013] ${
                  isMuted ? 'bg-[#E5484D]' : 'bg-[#22C55E]'
                }`}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-medium text-[#ECEEF2] truncate leading-tight">
                {currentUser.name || 'Người dùng'}
              </div>
              <div className="text-[11px] text-[#5A606D] truncate leading-tight mt-0.5">
                {currentUser.customStatus || (isMuted ? t('left.muted') : 'Sẵn sàng')}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-7 h-7 rounded-[5px] bg-[#181A1F] hover:bg-[#22252C] border border-white/[0.06] flex items-center justify-center text-[#8F95A3] hover:text-white transition-colors shrink-0"
            title={t('dock.settings')}
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-2 pt-1.5 border-t border-white/[0.05] flex items-center justify-between text-[10.5px] font-mono-code text-[#5A606D]">
          {showRamBadge ? (
            <span className="flex items-center gap-1.5 text-[#8F95A3]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              {realRamUsageMb.toFixed(1)} MB
            </span>
          ) : (
            <span>Opus 48kHz</span>
          )}
          <span className="font-sans text-[10.5px]">© zcwws - Văn Cường</span>
        </div>
      </div>
    </aside>
  );
};
