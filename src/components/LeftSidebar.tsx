import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  Hash,
  Lock,
  MicOff,
  Pencil,
  Plus,
  Search,
  Settings,
  Shield,
  Tag,
  Trash2,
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
  activeRoomName: string;
  connectionStatus: string;
  connectedFriends: Friend[];
  recentRooms: RecentRoom[];
  requireApproval: boolean;
  onToggleRequireApproval: (val: boolean) => void;
  pendingJoinRequests: { peerId: string; user: Friend }[];
  onAcceptJoinRequest: (peerId: string) => void;
  onRejectJoinRequest: (peerId: string) => void;
  onCreateRoom: (customName?: string) => void;
  onJoinFriend: (code: string, knownName?: string) => void;
  onCancelConnecting: () => void;
  onRenameActiveRoom: (name: string) => void;
  onRenameRecentRoom: (code: string, name: string) => void;
  onRemoveRecentRoom: (code: string) => void;
  onClearRecentRooms: () => void;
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
  activeRoomName,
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
  onCancelConnecting,
  onRenameActiveRoom,
  onRenameRecentRoom,
  onRemoveRecentRoom,
  onClearRecentRooms,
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
  const [newRoomName, setNewRoomName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  const [editingActiveName, setEditingActiveName] = useState(false);
  const [activeNameDraft, setActiveNameDraft] = useState('');
  const [editingRecentCode, setEditingRecentCode] = useState<string | null>(null);
  const [recentNameDraft, setRecentNameDraft] = useState('');

  const query = searchQuery.trim().toLowerCase();
  const filteredRecent = recentRooms.filter(
    (r) =>
      r.code.toLowerCase().includes(query) ||
      (r.name || '').toLowerCase().includes(query)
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

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isConnecting || inRoom) return;
    const name = newRoomName.trim();
    onCreateRoom(name || undefined);
    setNewRoomName('');
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim() || isConnecting) return;
    onJoinFriend(roomCodeInput.trim());
    setRoomCodeInput('');
  };

  const submitActiveRename = (e: React.FormEvent) => {
    e.preventDefault();
    onRenameActiveRoom(activeNameDraft);
    setEditingActiveName(false);
  };

  const submitRecentRename = (e: React.FormEvent, code: string) => {
    e.preventDefault();
    onRenameRecentRoom(code, recentNameDraft);
    setEditingRecentCode(null);
  };

  return (
    <aside className="w-[280px] h-full bg-[#16181F] border-r border-[#252936] flex flex-col justify-between shrink-0 select-none">
      <div className="flex flex-col flex-1 min-h-0">
        {/* Top Brand Row */}
        <div className="h-12 px-4 border-b border-[#252936] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size={22} className="shrink-0" />
            <span className="text-[14px] font-semibold tracking-tight text-[#F1F5F9]">
              Voxa
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-[5px] text-[11px] font-medium border ${
              inRoom
                ? 'bg-[#22C55E]/15 border-[#22C55E]/30 text-[#4ADE80]'
                : isConnecting
                ? 'bg-[#F59E0B]/15 border-[#F59E0B]/35 text-[#FBBF24]'
                : 'bg-[#1F232E] border-[#2D3343] text-[#CBD5E1]'
            }`}
          >
            {inRoom ? 'Đang thoại' : isConnecting ? 'Đang nối' : t('app.lobbyMode')}
          </span>
        </div>

        {/* Room Control Section */}
        <div className="p-3.5 border-b border-[#252936] space-y-3 shrink-0">
          {inRoom ? (
            <div className="surface-card rounded-lg p-3 space-y-2.5">
              {editingActiveName ? (
                <form onSubmit={submitActiveRename} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    autoFocus
                    maxLength={36}
                    value={activeNameDraft}
                    onChange={(e) => setActiveNameDraft(e.target.value)}
                    placeholder="Tên phòng mới..."
                    className="h-8 bg-[#12141A] border border-[#3B82F6] rounded-md px-2.5 text-[12.5px] text-white outline-none flex-1 min-w-0"
                  />
                  <button
                    type="submit"
                    className="h-8 w-8 rounded-md bg-[#3B82F6] text-white hover:bg-[#2563EB] flex items-center justify-center shrink-0"
                    title="Lưu tên phòng"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingActiveName(false)}
                    className="h-8 w-8 rounded-md bg-[#242836] text-[#A8B1C2] hover:text-white flex items-center justify-center shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0" />
                      <span className="text-[13.5px] font-semibold text-[#F1F5F9] truncate">
                        {activeRoomName || `Phòng #${activeRoomCode}`}
                      </span>
                      {isHost && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveNameDraft(activeRoomName);
                            setEditingActiveName(true);
                          }}
                          className="p-1 rounded text-[#8E98AC] hover:text-[#F1F5F9] hover:bg-white/[0.06] transition-colors shrink-0"
                          title="Đổi tên phòng"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="font-mono-code text-[11.5px] text-[#94A3B8] mt-1 pl-3.5">
                      Mã phòng: <span className="text-[#CBD5E1] font-medium">#{activeRoomCode}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="h-7 px-2.5 rounded-md bg-[#252A38] hover:bg-[#30374A] border border-[#343B4E] text-[11.5px] font-medium text-[#F1F5F9] flex items-center gap-1.5 transition-colors shrink-0"
                    title={t('left.copyCode')}
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                        <span>{t('left.copied')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#A8B1C2]" />
                        <span>Chép</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {isHost && (
                <button
                  type="button"
                  onClick={() => onToggleRequireApproval(!requireApproval)}
                  className="w-full pt-2.5 border-t border-[#282D3B] flex items-center justify-between text-[12px] text-[#CBD5E1] hover:text-white transition-colors"
                >
                  <span className="flex items-center gap-2">
                    {requireApproval ? (
                      <Lock className="w-3.5 h-3.5 text-[#F59E0B]" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5 text-[#22C55E]" />
                    )}
                    {t('left.requireApproval')}
                  </span>
                  <span
                    className={`w-8 h-[18px] rounded-full p-0.5 transition-colors flex items-center ${
                      requireApproval ? 'bg-[#F59E0B] justify-end' : 'bg-[#2C3242] justify-start'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm" />
                  </span>
                </button>
              )}

              {isHost && pendingJoinRequests.length > 0 && (
                <div className="pt-2.5 border-t border-[#282D3B] space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#FBBF24] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> {t('left.pendingRequests')} ({pendingJoinRequests.length})
                  </div>
                  {pendingJoinRequests.map((req) => (
                    <div
                      key={req.peerId}
                      className="flex items-center justify-between px-2.5 py-2 rounded-md bg-[#12141A] border border-[#F59E0B]/35"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={req.user.avatar}
                          alt={req.user.name}
                          className="w-6 h-6 rounded-full object-cover shrink-0"
                        />
                        <span className="text-[12.5px] font-medium text-white truncate">
                          {req.user.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onAcceptJoinRequest(req.peerId)}
                          className="p-1.5 rounded bg-[#22C55E]/15 text-[#4ADE80] hover:bg-[#22C55E] hover:text-[#111318]"
                          title={t('left.accept')}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectJoinRequest(req.peerId)}
                          className="p-1.5 rounded bg-[#EF4444]/15 text-[#F87171] hover:bg-[#EF4444] hover:text-white"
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
          ) : isConnecting ? (
            <div className="surface-card rounded-lg p-3 border-[#F59E0B]/40 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] animate-pulse shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-[#F1F5F9] truncate">
                    {activeRoomName || `Phòng #${activeRoomCode}`}
                  </div>
                  <div className="text-[12px] text-[#A8B1C2] truncate mt-0.5">
                    {connectionStatus}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancelConnecting}
                className="w-full h-8 rounded-md bg-[#EF4444]/15 hover:bg-[#EF4444] border border-[#EF4444]/40 text-[#FCA5A5] hover:text-white text-[12.5px] font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Hủy kết nối</span>
              </button>
            </div>
          ) : (
            <>
              {/* Section A: Create New Room (Clean Input + Full-width CTA) */}
              <form onSubmit={handleCreateSubmit} className="space-y-2">
                <div className="h-9 flex items-center gap-2 bg-[#111318] border border-[#2C3140] hover:border-[#3A4154] focus-within:border-[#3B82F6] rounded-lg px-3 transition-colors">
                  <Tag className="w-3.5 h-3.5 text-[#7D879B] shrink-0" />
                  <input
                    type="text"
                    maxLength={36}
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="Đặt tên phòng (tùy chọn)"
                    className="bg-transparent flex-1 text-[12.5px] text-[#F1F5F9] placeholder-[#7D879B] outline-none min-w-0"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-[13px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4 stroke-[2.2]" />
                  <span>Tạo phòng thoại mới</span>
                </button>
              </form>

              {/* Section B: Join Existing Room by Code */}
              <form onSubmit={handleJoinSubmit} className="space-y-1.5 pt-0.5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8E98AC]">
                  Hoặc vào bằng mã phòng
                </label>
                <div className="h-9 flex items-center gap-1.5 bg-[#111318] border border-[#2C3140] hover:border-[#3A4154] focus-within:border-[#3B82F6] rounded-lg pl-3 pr-1.5 transition-colors">
                  <Hash className="w-3.5 h-3.5 text-[#7D879B] shrink-0" />
                  <input
                    type="text"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value)}
                    placeholder="Nhập mã 6 ký tự"
                    className="bg-transparent flex-1 font-mono-code text-[12.5px] text-[#F1F5F9] placeholder:font-sans placeholder:normal-case placeholder-[#7D879B] outline-none min-w-0 uppercase"
                  />
                  <button
                    type="submit"
                    disabled={!roomCodeInput.trim()}
                    className={`h-6.5 px-3 py-1 rounded-md text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      roomCodeInput.trim()
                        ? 'bg-[#2A3142] hover:bg-[#353D52] text-[#F1F5F9] border border-[#3B445B]'
                        : 'bg-[#1D202A] text-[#6E778B] cursor-not-allowed'
                    }`}
                  >
                    Vào
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Scrollable Directory (Roster + Recent Rooms) */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {(inRoom || recentRooms.length > 2) && (
            <div className="h-8 flex items-center gap-2 bg-[#111318] border border-[#282D3B] focus-within:border-[#3B82F6] rounded-md px-2.5">
              <Search className="w-3.5 h-3.5 text-[#7D879B] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên hoặc mã phòng..."
                className="bg-transparent flex-1 text-[12px] text-[#F1F5F9] placeholder-[#7D879B] outline-none min-w-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[#7D879B] hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Active Room Roster */}
          {inRoom && (
            <div className="space-y-1.5">
              <div className="px-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.05em] text-[#949FB4]">
                <span>{t('left.participants')}</span>
                <span className="font-mono-code text-[#CBD5E1]">{allMembers.length}/8</span>
              </div>
              <div className="space-y-1">
                {allMembers.map((member) => {
                  const speaking = !!member.isSpeaking && !member.isMuted;
                  return (
                    <div
                      key={member.id}
                      className={`group relative flex items-center justify-between px-2.5 py-2 rounded-lg border transition-colors ${
                        speaking
                          ? 'bg-[#17261E] border-[#22C55E]/40'
                          : 'bg-[#1A1D26]/70 border-transparent hover:bg-[#1E222D] hover:border-[#2A303F]'
                      }`}
                    >
                      {speaking && (
                        <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#22C55E]" />
                      )}

                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={member.avatar}
                            alt={member.name}
                            className={`w-7 h-7 rounded-full object-cover ${
                              speaking ? 'ring-2 ring-[#22C55E]' : ''
                            }`}
                          />
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#16181F] ${
                              member.isMuted ? 'bg-[#EF4444]' : 'bg-[#22C55E]'
                            }`}
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[12.5px] font-semibold text-[#F1F5F9] truncate max-w-[125px]">
                              {member.name}
                            </span>
                            {member.isHost && <Crown className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />}
                          </div>
                          <div
                            className={`text-[11px] leading-tight truncate mt-0.5 ${
                              member.isMuted
                                ? 'text-[#F87171]'
                                : speaking
                                ? 'text-[#4ADE80] font-medium'
                                : 'text-[#8E98AC]'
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
                          <span className="font-mono-code text-[11px] font-medium text-[#4ADE80] bg-[#12141A] px-1.5 py-0.5 rounded border border-[#252A36] group-hover:hidden">
                            {member.pingMs}ms
                          </span>
                        )}

                        {!member.isLocal && isHost && (
                          <div className="hidden group-hover:flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => onRemoteMutePeer(member.id)}
                              className="p-1.5 rounded text-[#A8B1C2] hover:text-[#F59E0B] hover:bg-white/[0.08]"
                              title={t('left.remoteMute')}
                            >
                              <MicOff className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onKickPeer(member.id)}
                              className="p-1.5 rounded text-[#A8B1C2] hover:text-[#EF4444] hover:bg-white/[0.08]"
                              title={t('left.kick')}
                            >
                              <UserX className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recent Rooms */}
          <div className="space-y-2">
            <div className="px-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.05em] text-[#949FB4]">
              <span>{t('left.recentRooms')}</span>
              {recentRooms.length > 0 && (
                <button
                  type="button"
                  onClick={onClearRecentRooms}
                  className="text-[11px] font-medium normal-case tracking-normal text-[#8E98AC] hover:text-[#F87171] flex items-center gap-1 transition-colors"
                  title="Xóa toàn bộ lịch sử phòng"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Xóa hết</span>
                </button>
              )}
            </div>

            {filteredRecent.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#2C3140] bg-[#1A1D26]/55 p-4 text-center space-y-1.5">
                <div className="w-8 h-8 mx-auto rounded-lg bg-[#222633] border border-[#2F3546] flex items-center justify-center text-[#94A3B8]">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="text-[12.5px] font-medium text-[#CBD5E1]">
                  Chưa có phòng gần đây
                </div>
                <p className="text-[11.5px] text-[#8E98AC] leading-relaxed">
                  Phòng bạn tạo hoặc tham gia sẽ tự động lưu tại đây để kết nối lại nhanh.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {filteredRecent.map((room) => {
                  const active = inRoom && activeRoomCode === room.code;
                  const editingThis = editingRecentCode === room.code;

                  if (editingThis) {
                    return (
                      <form
                        key={room.code}
                        onSubmit={(e) => submitRecentRename(e, room.code)}
                        className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#1E222D] border border-[#3B82F6]"
                      >
                        <input
                          type="text"
                          autoFocus
                          maxLength={36}
                          value={recentNameDraft}
                          onChange={(e) => setRecentNameDraft(e.target.value)}
                          placeholder={`Tên phòng #${room.code}...`}
                          className="bg-[#12141A] rounded px-2 py-1 text-[12px] text-white outline-none flex-1 min-w-0"
                        />
                        <button
                          type="submit"
                          className="p-1.5 rounded bg-[#3B82F6] text-white"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingRecentCode(null)}
                          className="p-1.5 rounded text-[#A8B1C2] hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    );
                  }

                  return (
                    <div
                      key={room.code}
                      className={`group flex items-center justify-between px-2.5 py-2 rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#202636] border-[#3B82F6]/50 text-white'
                          : 'bg-[#1A1D26] border-[#262B38] hover:border-[#384054] hover:bg-[#202430] text-[#CBD5E1]'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={active || isConnecting}
                        onClick={() => onJoinFriend(room.code, room.name)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left disabled:cursor-default"
                        title={room.name ? `${room.name} (#${room.code})` : `Phòng #${room.code}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 border ${
                            active
                              ? 'bg-[#3B82F6]/20 border-[#3B82F6]/40 text-[#60A5FA]'
                              : 'bg-[#222634] border-[#2E3446] text-[#94A3B8]'
                          }`}
                        >
                          <Hash className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-semibold text-[#F1F5F9] truncate leading-tight">
                            {room.name || `Phòng #${room.code}`}
                          </div>
                          <div className="font-mono-code text-[11px] text-[#8E98AC] mt-0.5 leading-tight">
                            #{room.code} {room.wasHost ? '· Chủ phòng' : ''}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {active ? (
                          <span className="w-2 h-2 rounded-full bg-[#22C55E] mr-1" />
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingRecentCode(room.code);
                                setRecentNameDraft(room.name || '');
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1.5 rounded text-[#8E98AC] hover:text-[#F1F5F9] hover:bg-white/[0.08] transition-all"
                              title="Đổi tên phòng"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemoveRecentRoom(room.code);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1.5 rounded text-[#8E98AC] hover:text-[#EF4444] hover:bg-white/[0.08] transition-all"
                              title="Xóa khỏi danh sách"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pinned Profile Card & Footer */}
      <div className="p-3 border-t border-[#252936] bg-[#14161D] space-y-2 shrink-0">
        <div className="rounded-lg bg-[#1A1D26] border border-[#282D3B] px-2.5 py-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenProfileModal}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-md hover:opacity-90 transition-opacity"
            title={t('dock.profile')}
          >
            <div className="relative shrink-0">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className={`w-8 h-8 rounded-full object-cover ${
                  isSpeaking && !isMuted ? 'ring-2 ring-[#22C55E]' : 'ring-1 ring-white/15'
                }`}
              />
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#1A1D26] ${
                  isMuted ? 'bg-[#EF4444]' : 'bg-[#22C55E]'
                }`}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-[#F1F5F9] truncate leading-tight">
                {currentUser.name || 'Người dùng'}
              </div>
              <div className="text-[11.5px] text-[#94A3B8] truncate leading-tight mt-0.5">
                {currentUser.customStatus || (isMuted ? t('left.muted') : 'Sẵn sàng')}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-8 h-8 rounded-md bg-[#232735] hover:bg-[#2F3548] border border-[#32384B] flex items-center justify-center text-[#CBD5E1] hover:text-white transition-colors shrink-0"
            title={t('dock.settings')}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        <div className="px-1 flex items-center justify-between text-[11px] font-mono-code text-[#8E98AC]">
          {showRamBadge ? (
            <span className="flex items-center gap-1.5 text-[#CBD5E1]">
              <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
              {realRamUsageMb.toFixed(1)} MB
            </span>
          ) : (
            <span>Opus 48kHz</span>
          )}
          <span className="font-sans text-[11px] text-[#94A3B8]">© zcwws - Văn Cường</span>
        </div>
      </div>
    </aside>
  );
};
