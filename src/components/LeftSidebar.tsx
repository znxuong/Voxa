import React, { useState } from 'react';
import {
  Activity,
  AudioWaveform,
  Check,
  Copy,
  Crown,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  Search,
  Settings,
  Shield,
  Unlock,
  UserCheck,
  Users,
  UserX,
  Volume2,
  X,
} from 'lucide-react';
import { Friend, RecentRoom } from '../types';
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
  onKickPeer: (peerId: string) => void;
  onRemoteMutePeer: (peerId: string) => void;
  isMuted: boolean;
  isSpeaking: boolean;
  activeNav: 'chat' | 'members' | 'audio';
  onChangeNav: (nav: 'chat' | 'members' | 'audio') => void;
  onOpenSettings: () => void;
  onOpenProfileModal: () => void;
  onStartMicCheck: () => void;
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
  isSpeaking,
  activeNav,
  onChangeNav,
  onOpenSettings,
  onOpenProfileModal,
  onStartMicCheck,
  realRamUsageMb,
}) => {
  const { t } = useLanguage();
  const [filterTab, setFilterTab] = useState<'all' | 'rooms' | 'people'>('all');
  const [showSearch, setShowSearch] = useState(false);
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
    <div className="flex h-full shrink-0 select-none">
      {/* 1. Far-Left Slim Icon Rail */}
      <nav className="w-[70px] h-full bg-[#16171E] border-r border-white/[0.06] flex flex-col items-center justify-between py-5 shrink-0">
        {/* Top Brand Icon */}
        <div className="flex flex-col items-center gap-6">
          <div
            className="w-11 h-11 rounded-2xl bg-[#5B61F6] flex items-center justify-center text-white shadow-sm"
            title={APP_CONFIG.name}
          >
            <AudioWaveform className="w-5 h-5" />
          </div>

          <div className="w-7 h-px bg-white/[0.08]" />

          {/* Nav Icons */}
          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => onChangeNav('chat')}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${
                activeNav === 'chat'
                  ? 'bg-[#5B61F6] text-white'
                  : 'text-[#7B7F94] hover:text-white hover:bg-white/[0.05]'
              }`}
              title="Phòng thoại & Chat"
            >
              <MessageSquare className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => onChangeNav('members')}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors relative ${
                activeNav === 'members'
                  ? 'bg-[#5B61F6] text-white'
                  : 'text-[#7B7F94] hover:text-white hover:bg-white/[0.05]'
              }`}
              title="Thành viên & Âm lượng"
            >
              <Users className="w-5 h-5" />
              {inRoom && connectedFriends.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#34D399]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeNav('audio');
                onStartMicCheck();
              }}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${
                activeNav === 'audio'
                  ? 'bg-[#5B61F6] text-white'
                  : 'text-[#7B7F94] hover:text-white hover:bg-white/[0.05]'
              }`}
              title="Kiểm tra Micro & Lọc ồn"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Bottom Settings + User Avatar */}
        <div className="flex flex-col items-center gap-3.5">
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-[#7B7F94] hover:text-white hover:bg-white/[0.05] transition-colors"
            title={t('dock.settings')}
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenProfileModal}
            className="relative group"
            title={currentUser.name || t('dock.profile')}
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className={`w-10 h-10 rounded-full object-cover transition-all ${
                isSpeaking && !isMuted
                  ? 'ring-2 ring-[#34D399]'
                  : 'ring-2 ring-white/10 group-hover:ring-[#5B61F6]'
              }`}
            />
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#16171E] ${
                isMuted ? 'bg-[#EF4444]' : 'bg-[#34D399]'
              }`}
            />
          </button>
        </div>
      </nav>

      {/* 2. Directory Column */}
      <aside className="w-[305px] h-full bg-[#1B1C24] border-r border-white/[0.06] flex flex-col justify-between shrink-0">
        <div className="flex flex-col flex-1 min-h-0">
          {/* Heading Row */}
          <div className="px-5 pt-5 pb-4 flex items-center justify-between">
            <h1 className="text-[22px] font-bold text-white tracking-tight">
              Phòng thoại
            </h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSearch((v) => !v)}
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                  showSearch
                    ? 'bg-[#5B61F6] text-white'
                    : 'bg-[#242530] hover:bg-[#2E303E] text-[#C9CDD8]'
                }`}
                title="Tìm kiếm"
              >
                <Search className="w-4 h-4" />
              </button>
              {!inRoom && (
                <button
                  type="button"
                  onClick={onCreateRoom}
                  disabled={isConnecting}
                  className="w-9 h-9 rounded-xl bg-[#242530] hover:bg-[#2E303E] text-[#C9CDD8] hover:text-white flex items-center justify-center transition-colors disabled:opacity-40"
                  title={t('left.createRoom')}
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Highlighted Banner Card */}
          <div className="px-5 mb-4">
            {inRoom ? (
              <div className="rounded-2xl p-4 bg-[#5B61F6] text-white flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-white/80">
                    Mã phòng đang mở
                  </div>
                  <div className="text-[18px] font-bold tracking-wider truncate">
                    #{activeRoomCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="w-10 h-10 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
                  title={t('left.copyCode')}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onCreateRoom}
                disabled={isConnecting}
                className="w-full text-left rounded-2xl p-4 bg-[#5B61F6] hover:bg-[#4F55E6] text-white flex items-center justify-between gap-3 transition-colors disabled:opacity-50"
              >
                <div className="min-w-0">
                  <div className="text-[15px] font-bold leading-snug">
                    {isConnecting ? 'Đang kết nối...' : 'Tạo phòng thoại riêng'}
                  </div>
                  <div className="text-[12.5px] text-white/80 mt-0.5 truncate">
                    {isConnecting ? connectionStatus : 'Mở phòng 1 chạm · Lọc ồn AI'}
                  </div>
                </div>
                <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Plus className="w-5 h-5" />
                </span>
              </button>
            )}
          </div>

          {/* Search input when toggled */}
          {showSearch && (
            <div className="px-5 mb-3">
              <div className="flex items-center gap-2 bg-[#242530] border border-white/[0.07] focus-within:border-[#5B61F6] rounded-xl px-3 py-2">
                <Search className="w-4 h-4 text-[#8E92A4] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm phòng hoặc tên bạn bè..."
                  className="bg-transparent flex-1 text-[13.5px] text-white placeholder-[#7B7F94] outline-none min-w-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[#8E92A4] hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Segmented Filter Tabs */}
          <div className="px-5 mb-3 flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'rooms', label: 'Phòng' },
                { id: 'people', label: 'Thành viên' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-semibold transition-colors ${
                  filterTab === tab.id
                    ? 'bg-[#5B61F6] text-white'
                    : 'text-[#8E92A4] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Quick Join Code Input (when not in room) */}
          {!inRoom && (
            <form onSubmit={handleJoinSubmit} className="px-5 mb-3">
              <div className="flex items-center gap-2 bg-[#242530] border border-white/[0.07] focus-within:border-[#5B61F6] rounded-xl p-1.5">
                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value)}
                  placeholder="Nhập mã phòng bạn bè..."
                  disabled={isConnecting}
                  className="bg-transparent flex-1 text-[13.5px] text-white placeholder-[#7B7F94] outline-none px-2.5 min-w-0"
                />
                <button
                  type="submit"
                  disabled={!roomCodeInput.trim() || isConnecting}
                  className="px-3.5 py-1.5 rounded-lg bg-[#5B61F6] hover:bg-[#4F55E6] text-white text-[13px] font-semibold disabled:opacity-40 transition-colors shrink-0"
                >
                  Vào
                </button>
              </div>
            </form>
          )}

          {/* Scrollable List */}
          <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
            {/* Host Approval Toggle + Requests when in room */}
            {inRoom && isHost && (
              <div className="px-2 pb-2 space-y-2">
                <button
                  type="button"
                  onClick={() => onToggleRequireApproval(!requireApproval)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#242530] hover:bg-[#2B2C39] text-[13px] transition-colors"
                >
                  <span className="flex items-center gap-2 text-[#D1D5DB]">
                    {requireApproval ? (
                      <Lock className="w-4 h-4 text-[#F59E0B]" />
                    ) : (
                      <Unlock className="w-4 h-4 text-[#34D399]" />
                    )}
                    {t('left.requireApproval')}
                  </span>
                  <span className={requireApproval ? 'text-[#F59E0B] font-semibold' : 'text-[#8E92A4]'}>
                    {requireApproval ? 'Bật' : 'Tắt'}
                  </span>
                </button>

                {pendingJoinRequests.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="px-1 text-[12px] font-semibold text-[#F59E0B] flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" /> {t('left.pendingRequests')} ({pendingJoinRequests.length})
                    </div>
                    {pendingJoinRequests.map((req) => (
                      <div
                        key={req.peerId}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#242530] border border-[#F59E0B]/30"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img src={req.user.avatar} alt={req.user.name} className="w-8 h-8 rounded-full object-cover" />
                          <span className="text-[13.5px] font-medium text-white truncate">{req.user.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onAcceptJoinRequest(req.peerId)}
                            className="p-1.5 rounded-lg bg-[#34D399]/20 text-[#34D399] hover:bg-[#34D399] hover:text-[#13141A]"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectJoinRequest(req.peerId)}
                            className="p-1.5 rounded-lg bg-[#EF4444]/20 text-[#EF4444] hover:bg-[#EF4444] hover:text-white"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Members in active room */}
            {inRoom && (filterTab === 'all' || filterTab === 'people') && (
              <div className="space-y-1">
                <div className="px-3 py-1.5 text-[12px] font-semibold text-[#7B7F94]">
                  Đang trong phòng ({allMembers.length})
                </div>
                {allMembers.map((member) => {
                  const speaking = !!member.isSpeaking && !member.isMuted;
                  return (
                    <div
                      key={member.id}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-2xl transition-colors ${
                        speaking ? 'bg-[#252736]' : 'hover:bg-[#22232E]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={member.avatar}
                            alt={member.name}
                            className={`w-11 h-11 rounded-full object-cover ${
                              speaking ? 'ring-2 ring-[#34D399]' : ''
                            }`}
                          />
                          <span
                            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#1B1C24] ${
                              member.isMuted ? 'bg-[#EF4444]' : 'bg-[#34D399]'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[14px] font-semibold text-white truncate max-w-[130px]">
                              {member.name}
                            </span>
                            {member.isHost && <Crown className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />}
                          </div>
                          <div
                            className={`text-[12.5px] truncate ${
                              member.isMuted
                                ? 'text-[#EF4444]'
                                : speaking
                                ? 'text-[#34D399] font-medium'
                                : 'text-[#8E92A4]'
                            }`}
                          >
                            {member.isMuted
                              ? 'Đang tắt mic'
                              : speaking
                              ? 'Đang nói...'
                              : member.isLocal
                              ? 'Bạn'
                              : member.pingMs != null
                              ? `${member.pingMs} ms`
                              : 'Đang nghe'}
                          </div>
                        </div>
                      </div>

                      {!member.isLocal && isHost && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onRemoteMutePeer(member.id)}
                            className="p-1.5 rounded-lg text-[#8E92A4] hover:text-[#F59E0B] hover:bg-white/[0.06]"
                            title={t('left.remoteMute')}
                          >
                            <MicOff className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onKickPeer(member.id)}
                            className="p-1.5 rounded-lg text-[#8E92A4] hover:text-[#EF4444] hover:bg-white/[0.06]"
                            title={t('left.kick')}
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Recent Rooms */}
            {(filterTab === 'all' || filterTab === 'rooms') && (
              <div className="space-y-1 pt-1">
                <div className="px-3 py-1.5 text-[12px] font-semibold text-[#7B7F94]">
                  Phòng gần đây
                </div>
                {filteredRecent.length === 0 ? (
                  <p className="px-3 py-2 text-[13px] text-[#7B7F94]">
                    Chưa có lịch sử phòng nào.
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
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-left transition-colors ${
                          active
                            ? 'bg-[#262835] text-white'
                            : 'hover:bg-[#22232E] text-[#D1D5DB]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[#5B61F6] text-white'
                                : 'bg-[#242530] text-[#8E92A4]'
                            }`}
                          >
                            <AudioWaveform className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold text-white truncate">
                              Phòng #{room.code}
                            </div>
                            <div className="text-[12.5px] text-[#8E92A4]">
                              {active ? 'Đang tham gia' : 'Nhấn để kết nối lại'}
                            </div>
                          </div>
                        </div>
                        {active && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Clean Footer */}
        <div className="px-5 py-3 border-t border-white/[0.06] flex items-center justify-between text-[12px] text-[#7B7F94]">
          <span className="flex items-center gap-1.5 text-[#34D399] font-medium">
            <Activity className="w-3.5 h-3.5" /> {realRamUsageMb.toFixed(1)} MB
          </span>
          <span>© zcwws - Văn Cường</span>
        </div>
      </aside>
    </div>
  );
};
