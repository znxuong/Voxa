import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { LeftSidebar } from './components/LeftSidebar';
import { VoiceStage } from './components/VoiceStage';
import { SettingsModal } from './components/SettingsModal';
import { ProfileModal } from './components/ProfileModal';
import { useVoiceEngine } from './hooks/useVoiceEngine';
import { Friend, Message } from './types';
import { APP_CONFIG } from './config/appConfig';
import { generateInitialAvatar } from './utils/avatar';

const PROFILE_STORAGE_KEY = `${APP_CONFIG.storagePrefix}user_profile`;
const SHOW_RAM_STORAGE_KEY = `${APP_CONFIG.storagePrefix}show_ram`;

export default function App() {
  const [currentUser, setCurrentUser] = useState<Friend>(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as Friend;
      }
    } catch {}
    return {
      id: `user-${Date.now()}`,
      name: '',
      avatar: generateInitialAvatar('V'),
      status: 'online',
    };
  });

  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(() => !currentUser.name);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [activeNav, setActiveNav] = useState<'chat' | 'members' | 'audio'>('chat');
  const [messages, setMessages] = useState<Message[]>([]);

  const [realRamUsageMb, setRealRamUsageMb] = useState<number>(24.0);
  const [showRamBadge, setShowRamBadge] = useState<boolean>(() => {
    const saved = localStorage.getItem(SHOW_RAM_STORAGE_KEY);
    return saved !== null ? saved === 'true' : true;
  });

  const handleToggleRamBadge = (val: boolean) => {
    setShowRamBadge(val);
    localStorage.setItem(SHOW_RAM_STORAGE_KEY, String(val));
  };

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const stats = await invoke<{ ram_usage_mb?: number }>('get_system_stats');
        if (stats && typeof stats.ram_usage_mb === 'number') {
          setRealRamUsageMb(stats.ram_usage_mb);
        }
      } catch {}
    };
    fetchStats();
    const interval = setInterval(fetchStats, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleReceiveMessage = useCallback((msg: Message) => {
    setMessages((prev) => [...prev, msg]);
  }, []);

  const voice = useVoiceEngine({
    currentUser,
    onReceiveMessage: handleReceiveMessage,
  });

  useEffect(() => {
    if (!voice.inRoom) {
      setMessages([]);
      setActiveNav((prev) => (prev === 'members' ? 'chat' : prev));
    } else {
      setActiveNav('chat');
    }
  }, [voice.inRoom]);

  const handleSaveProfile = (newProfile: Friend) => {
    setCurrentUser(newProfile);
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(newProfile));
    voice.broadcastProfileUpdate(newProfile);
    setIsProfileModalOpen(false);
  };

  const handleSendMessage = (text: string, imageUrl?: string) => {
    const msg = voice.sendChatMessage(text, imageUrl);
    if (msg) {
      setMessages((prev) => [...prev, msg]);
    }
  };

  return (
    <div className="flex h-screen w-screen bg-[#111318] text-[#F1F5F9] overflow-hidden select-none">
      <LeftSidebar
        currentUser={currentUser}
        inRoom={voice.inRoom}
        isHost={voice.isHost}
        isConnecting={voice.isConnecting}
        activeRoomCode={voice.activeRoomCode}
        activeRoomName={voice.activeRoomName}
        connectionStatus={voice.connectionStatus}
        connectedFriends={voice.connectedPeers}
        recentRooms={voice.recentRooms}
        requireApproval={voice.requireApproval}
        onToggleRequireApproval={voice.setRequireApproval}
        pendingJoinRequests={voice.pendingJoinRequests}
        onAcceptJoinRequest={voice.acceptJoinRequest}
        onRejectJoinRequest={voice.rejectJoinRequest}
        onCreateRoom={voice.createRoom}
        onJoinFriend={voice.joinFriendRoom}
        onCancelConnecting={voice.cancelConnecting}
        onRenameActiveRoom={voice.renameActiveRoom}
        onRenameRecentRoom={voice.renameRecentRoom}
        onRemoveRecentRoom={voice.removeRecentRoom}
        onClearRecentRooms={voice.clearRecentRooms}
        onKickPeer={voice.kickPeer}
        onRemoteMutePeer={voice.remoteMutePeer}
        isMuted={voice.isMuted}
        isSpeaking={voice.isSpeaking}
        onOpenSettings={() => {
          voice.startMicCheck();
          setIsSettingsOpen(true);
        }}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        realRamUsageMb={realRamUsageMb}
        showRamBadge={showRamBadge}
      />

      <VoiceStage
        inRoom={voice.inRoom}
        isHost={voice.isHost}
        isConnecting={voice.isConnecting}
        connectionStatus={voice.connectionStatus}
        currentUser={currentUser}
        participants={voice.connectedPeers}
        messages={messages}
        onSendMessage={handleSendMessage}
        isMuted={voice.isMuted}
        isDeafened={voice.isDeafened}
        isSpeaking={voice.isSpeaking}
        audioLevel={voice.audioLevel}
        activeRoomCode={voice.activeRoomCode}
        activeRoomName={voice.activeRoomName}
        activeNoiseEngine={voice.activeNoiseEngine}
        noiseMode={voice.noiseMode}
        onChangeNoiseMode={voice.setNoiseMode}
        voiceInputMode={voice.voiceInputMode}
        onChangeVoiceInputMode={voice.setVoiceInputMode}
        isPttPressed={voice.isPttPressed}
        pttKeyLabel={voice.pttKeyConfig.label}
        micMonitorEnabled={voice.micMonitorEnabled}
        onToggleMicMonitor={() => voice.setMicMonitorEnabled(!voice.micMonitorEnabled)}
        onStartMicCheck={voice.startMicCheck}
        onSetPeerVolume={voice.setPeerVolume}
        onToggleLocalMutePeer={voice.toggleLocalMutePeer}
        onOpenSettings={() => {
          voice.startMicCheck();
          setIsSettingsOpen(true);
        }}
        onToggleMute={voice.toggleMute}
        onToggleDeafen={voice.toggleDeafen}
        onCancelConnecting={voice.cancelConnecting}
        onLeaveRoom={voice.leaveOrEndRoom}
        roomNotification={voice.roomNotification}
        onClearNotification={voice.clearRoomNotification}
        activeNav={activeNav}
        onChangeNav={setActiveNav}
        realRamUsageMb={realRamUsageMb}
      />

      <ProfileModal
        isOpen={isProfileModalOpen}
        initialProfile={currentUser.name ? currentUser : null}
        onSave={handleSaveProfile}
        onClose={() => setIsProfileModalOpen(false)}
        isEditing={Boolean(currentUser.name)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        inputDevices={voice.inputDevices}
        outputDevices={voice.outputDevices}
        selectedInputId={voice.selectedInputId}
        selectedOutputId={voice.selectedOutputId}
        onSelectInputDevice={voice.setSelectedInputId}
        onSelectOutputDevice={voice.changeOutputDevice}
        onRefreshDevices={voice.refreshDevices}
        noiseMode={voice.noiseMode}
        onChangeNoiseMode={voice.setNoiseMode}
        highPassFilter={voice.highPassFilter}
        onToggleHighPass={voice.setHighPassFilter}
        echoCancellation={voice.echoCancellation}
        onToggleEcho={voice.setEchoCancellation}
        autoGainControl={voice.autoGainControl}
        onToggleAutoGain={voice.setAutoGainControl}
        antiClipLimiter={voice.antiClipLimiter}
        onToggleAntiClip={voice.setAntiClipLimiter}
        voiceInputMode={voice.voiceInputMode}
        onVoiceInputModeChange={voice.setVoiceInputMode}
        pttKeyConfig={voice.pttKeyConfig}
        onPttKeyChange={voice.setPttKeyConfig}
        vadThreshold={voice.vadThreshold}
        onVadThresholdChange={voice.setVadThreshold}
        audioLevel={voice.audioLevel}
        isSpeaking={voice.isSpeaking}
        micMonitorEnabled={voice.micMonitorEnabled}
        onToggleMicMonitor={voice.setMicMonitorEnabled}
        turnConfig={voice.turnConfig}
        onSaveTurnConfig={voice.saveTurnConfig}
        realRamUsageMb={realRamUsageMb}
        showRamBadge={showRamBadge}
        onToggleRamBadge={handleToggleRamBadge}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
      />
    </div>
  );
}
