import React, { useState } from 'react';
import {
  AudioWaveform,
  Check,
  Copy,
  Cpu,
  Crown,
  Headphones,
  HeadphoneOff,
  Lock,
  Mic,
  MicOff,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { Friend, NoiseSuppressionMode, RecentRoom } from '../types';
import { APP_CONFIG } from '../config/appConfig';
import { useLanguage } from '../i18n';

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
  onLeaveRoom: () => void;
  onKickPeer: (peerId: string) => void;
  onRemoteMutePeer: (peerId: string) => void;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
  noiseMode: NoiseSuppressionMode;
  onCycleNoiseMode: () => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onOpenSettings: () => void;
  onOpenProfileModal: () => void;
  showRamBadge: boolean;
  realRamUsageMb: number;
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
  isDeafened,
  isSpeaking,
  noiseMode,
  onCycleNoiseMode,
  onToggleMute,
  onToggleDeafen,
  onOpenSettings,
  onOpenProfileModal,
  showRamBadge,
  realRamUsageMb,
}) => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [inputCode, setInputCode] = useState('');

  const allInRoom = [
    { ...currentUser, isSpeaking: isSpeaking && !isMuted, isMuted, isLocal: true },
    ...connectedFriends.map((f) => ({ ...f, isLocal: false })),
  ];

  const query = searchQuery.trim().toLowerCase();
  const filteredRecentRooms = recentRooms.filter((r) =>
    r.code.toLowerCase().includes(query)
  );
  const filteredFriends = connectedFriends.filter((f) =>
    f.name.toLowerCase().includes(query)
  );

  const handleCopyCode = () => {
    if (!activeRoomCode) return;
    navigator.clipboard.writeText(activeRoomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim() || isConnecting) return;
    onJoinFriend(inputCode.trim());
    setInputCode('');
  };

  return (
    <aside className="w-72 h-full bg-[#1A1E26] border-r border-[#2D3340] flex flex-col justify-between select-none shrink-0 z-10">
      {/* Top Scrollable Directory */}
      <div className="p-4 space-y-5 overflow-y-auto flex-1">
        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#8B93A4] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm phòng, thành viên..."
            className="w-full bg-[#222731] border border-[#2D3340] focus:border-[#5B8DEF] rounded-lg pl-9 pr-3 py-2 text-xs text-[#E5E7EB] placeholder-[#7C8494] outline-none transition-colors"
          />
        </div>

        {/* MY ROOMS */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold tracking-wider text-[#7C8494] uppercase">
              MY ROOMS
            </span>
            {!inRoom && (
              <button
                type="button"
                onClick={onCreateRoom}
                disabled={isConnecting}
                className="text-[11px] font-medium text-[#5B8DEF] hover:underline flex items-center gap-1 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" /> Tạo phòng
              </button>
            )}
          </div>

          {inRoom ? (
            <div className="space-y-2">
              {/* Active Highlighted Room Row */}
              <div className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#222731] border border-[#2D3340] text-xs font-medium text-white">
                <span className="flex items-center gap-2 truncate">
                  <AudioWaveform className="w-4 h-4 text-[#34D399] shrink-0" />
                  <span className="truncate font-mono">
                    #{activeRoomCode} (Live)
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="p-1 rounded hover:bg-[#2D3340] text-[#8B93A4] hover:text-white transition-colors"
                  title={t('left.copyCode')}
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#34D399]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {/* 2x2 Mini Grid of Participants in Current Room */}
              <div className="grid grid-cols-2 gap-1.5 pl-1">
                {allInRoom.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-[#222731]/80 border border-[#2D3340]"
                  >
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className={`w-5 h-5 rounded-full object-cover shrink-0 ${
                        member.isSpeaking && !member.isMuted
                          ? 'ring-2 ring-[#34D399]'
                          : ''
                      }`}
                    />
                    <span className="text-[11px] text-[#D1D5DB] truncate">
                      {member.name}
                    </span>
                  </div>
                ))}
              </div>

              {/* Host Approval Toggle */}
              {isHost && (
                <button
                  type="button"
                  onClick={() => onToggleRequireApproval(!requireApproval)}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#222731]/60 hover:bg-[#222731] border border-[#2D3340] text-[11px] transition-colors"
                  title={t('left.requireApprovalDesc')}
                >
                  <span className="flex items-center gap-1.5 text-[#9CA3AF]">
                    {requireApproval ? (
                      <Lock className="w-3.5 h-3.5 text-[#F59E0B]" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5 text-[#34D399]" />
                    )}
                    {t('left.requireApproval')}
                  </span>
                  <span className={requireApproval ? 'text-[#F59E0B] font-semibold' : 'text-[#7C8494]'}>
                    {requireApproval ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}

              {/* Pending Join Requests */}
              {isHost && pendingJoinRequests.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between px-1 text-[11px] font-semibold text-[#F59E0B]">
                    <span className="flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5" /> {t('left.pendingRequests')}
                    </span>
                    <span>{pendingJoinRequests.length}</span>
                  </div>
                  {pendingJoinRequests.map((req) => (
                    <div
                      key={req.peerId}
                      className="flex items-center justify-between p-2 rounded-lg bg-[#222731] border border-[#F59E0B]/40"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={req.user.avatar}
                          alt={req.user.name}
                          className="w-6 h-6 rounded-full object-cover"
                        />
                        <span className="text-xs text-white truncate">{req.user.name}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onAcceptJoinRequest(req.peerId)}
                          className="p-1 rounded bg-[#34D399]/20 text-[#34D399] hover:bg-[#34D399] hover:text-[#12151B]"
                          title={t('left.accept')}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectJoinRequest(req.peerId)}
                          className="p-1 rounded bg-[#EF4444]/20 text-[#EF4444] hover:bg-[#EF4444] hover:text-white"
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
            <div className="space-y-2">
              <form onSubmit={handleJoin} className="flex items-center gap-1.5 bg-[#222731] border border-[#2D3340] focus-within:border-[#5B8DEF] rounded-lg p-1">
                <input
                  type="text"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                  placeholder={t('left.enterCodePlaceholder')}
                  disabled={isConnecting}
                  className="bg-transparent flex-1 text-xs text-white placeholder-[#7C8494] outline-none px-2 font-mono uppercase min-w-0"
                />
                <button
                  type="submit"
                  disabled={!inputCode.trim() || isConnecting}
                  className="px-2.5 py-1 rounded-md bg-[#5B8DEF] hover:bg-[#4B7DE0] text-white font-medium text-xs disabled:opacity-40 transition-colors shrink-0"
                >
                  {t('left.join')}
                </button>
              </form>

              {isConnecting && (
                <p className="text-[11px] text-[#5B8DEF] px-1 truncate">{connectionStatus}</p>
              )}

              {filteredRecentRooms.map((room) => (
                <button
                  key={room.code}
                  type="button"
                  onClick={() => onJoinFriend(room.code)}
                  disabled={isConnecting}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#9CA3AF] hover:bg-[#222731] hover:text-white transition-colors"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Users className="w-4 h-4 text-[#8B93A4] shrink-0" />
                    <span className="font-mono">Phòng #{room.code}</span>
                  </span>
                  <span className="text-[10px] text-[#5B8DEF]">{t('left.join')}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* DIRECT / CONNECTED MEMBERS */}
        <div className="space-y-2">
          <div className="px-1 text-[11px] font-semibold tracking-wider text-[#7C8494] uppercase">
            {inRoom ? 'IN ROOM' : 'QUICK CONNECT'}
          </div>

          {!inRoom ? (
            <button
              type="button"
              onClick={onCreateRoom}
              disabled={isConnecting}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#222731] hover:bg-[#29303D] border border-[#2D3340] text-xs font-medium text-[#E5E7EB] transition-colors disabled:opacity-50"
            >
              <UserPlus className="w-4 h-4 text-[#34D399]" />
              <span>{t('left.createRoom')}</span>
            </button>
          ) : filteredFriends.length === 0 ? (
            <p className="px-2 text-[11px] text-[#7C8494]">
              Chia sẻ mã #{activeRoomCode} để bạn bè vào phòng.
            </p>
          ) : (
            <div className="space-y-1">
              {filteredFriends.map((friend) => (
                <div
                  key={friend.id}
                  className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#222731] transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <img
                        src={friend.avatar}
                        alt={friend.name}
                        className="w-7 h-7 rounded-full object-cover"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#1A1E26] bg-[#34D399]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-medium text-[#D1D5DB] truncate max-w-[100px]">
                          {friend.name}
                        </span>
                        {friend.isHost && <Crown className="w-3 h-3 text-[#F59E0B] shrink-0" />}
                      </div>
                      <span className="text-[10px] text-[#7C8494]">
                        {friend.pingMs != null ? `${friend.pingMs} ms` : 'Online'}
                      </span>
                    </div>
                  </div>

                  {isHost && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRemoteMutePeer(friend.id)}
                        className="p-1 rounded text-[#8B93A4] hover:text-[#F59E0B] hover:bg-[#2D3340] transition-colors"
                        title={t('left.remoteMute')}
                      >
                        {friend.isMuted ? (
                          <MicOff className="w-3.5 h-3.5 text-[#EF4444]" />
                        ) : (
                          <Mic className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onKickPeer(friend.id)}
                        className="p-1 rounded text-[#8B93A4] hover:text-[#EF4444] hover:bg-[#2D3340] transition-colors"
                        title={t('left.kick')}
                      >
                        <UserX className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Fixed Bottom User Profile Card + Copyright */}
      <div className="p-3 border-t border-[#2D3340] space-y-2">
        <div className="bg-[#222731] border border-[#2D3340] rounded-xl p-3 space-y-3">
          {/* Top Row */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onOpenProfileModal}
              className="flex items-center gap-2.5 min-w-0 text-left flex-1"
              title={t('dock.profile')}
            >
              <div className="relative shrink-0">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-9 h-9 rounded-full object-cover"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#34D399] border-2 border-[#222731]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {currentUser.name || APP_CONFIG.name}
                </div>
                <div className="text-[11px] text-[#8B93A4] truncate">
                  {isDeafened
                    ? t('left.deafened')
                    : isMuted
                    ? t('left.muted')
                    : currentUser.customStatus || 'Active'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenProfileModal}
              className="p-1.5 rounded-lg text-[#8B93A4] hover:text-white hover:bg-[#2D3340] transition-colors"
              title={t('dock.profile')}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom Row: 4 Equal Square Rounded Buttons */}
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className={`h-9 rounded-lg flex items-center justify-center border transition-colors ${
                !isMuted
                  ? 'bg-[#5B8DEF] border-[#5B8DEF] text-white'
                  : 'bg-[#1A1E26] border-[#EF4444]/60 text-[#EF4444]'
              }`}
              title={isMuted ? t('dock.micOn') : t('dock.micOff')}
            >
              {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onToggleDeafen}
              className={`h-9 rounded-lg flex items-center justify-center border transition-colors ${
                isDeafened
                  ? 'bg-[#EF4444]/15 border-[#EF4444]/60 text-[#EF4444]'
                  : 'bg-[#1A1E26] border-[#2D3340] text-[#9CA3AF] hover:text-white'
              }`}
              title={isDeafened ? t('dock.deafenOn') : t('dock.deafenOff')}
            >
              {isDeafened ? (
                <HeadphoneOff className="w-4 h-4" />
              ) : (
                <Headphones className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onCycleNoiseMode}
              className={`h-9 rounded-lg flex items-center justify-center border transition-colors ${
                noiseMode !== 'off'
                  ? 'bg-[#1A1E26] border-[#34D399]/50 text-[#34D399]'
                  : 'bg-[#1A1E26] border-[#2D3340] text-[#9CA3AF] hover:text-white'
              }`}
              title={`Lọc ồn: ${noiseMode.toUpperCase()}`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="h-9 rounded-lg bg-[#1A1E26] border border-[#2D3340] text-[#9CA3AF] hover:text-white flex items-center justify-center transition-colors"
              title={t('dock.settings')}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* RAM & Copyright Strip */}
        <div className="px-1 flex items-center justify-between text-[10px] text-[#7C8494]">
          {showRamBadge ? (
            <span className="flex items-center gap-1 text-[#34D399] font-mono">
              <Cpu className="w-3 h-3" /> {realRamUsageMb.toFixed(1)} MB
            </span>
          ) : (
            <span>{APP_CONFIG.name}</span>
          )}
          <span className="truncate">COPYRIGHT © zcwws - Văn Cường</span>
        </div>
      </div>
    </aside>
  );
};
