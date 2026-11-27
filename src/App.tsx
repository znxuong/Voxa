import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { LeftSidebar } from './components/LeftSidebar';
import { VoiceStage } from './components/VoiceStage';
import { ChatPanel } from './components/ChatPanel';
import { SettingsModal } from './components/SettingsModal';
import { ProfileModal } from './components/ProfileModal';
import { useVoiceEngine } from './hooks/useVoiceEngine';
import { Friend, Message, NoiseSuppressionMode } from './types';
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
  const [messages, setMessages] = useState<Message[]>([]);

  const [realRamUsageMb, setRealRamUsageMb] = useState<number>(34.5);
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

  const cycleNoiseMode = () => {
    const order: NoiseSuppressionMode[] = ['gtcrn', 'rnnoise', 'webrtc', 'off'];
    const idx = order.indexOf(voice.noiseMode);
    voice.setNoiseMode(order[(idx + 1) % order.length]);
  };

  return (
    <div className="flex h-screen w-screen bg-[#12151B] text-[#E5E7EB] overflow-hidden select-none">
      <LeftSidebar
        currentUser={currentUser}
        inRoom={voice.inRoom}
        isHost={voice.isHost}
        isConnecting={voice.isConnecting}
        activeRoomCode={voice.activeRoomCode}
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
        onLeaveRoom={voice.leaveOrEndRoom}
        onKickPeer={voice.kickPeer}
        onRemoteMutePeer={voice.remoteMutePeer}
        isMuted={voice.isMuted}
        isDeafened={voice.isDeafened}
        isSpeaking={voice.isSpeaking}
        noiseMode={voice.noiseMode}
        onCycleNoiseMode={cycleNoiseMode}
        onToggleMute={voice.toggleMute}
        onToggleDeafen={voice.toggleDeafen}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        showRamBadge={showRamBadge}
        realRamUsageMb={realRamUsageMb}
      />

      <VoiceStage
        inRoom={voice.inRoom}
        isHost={voice.isHost}
        isConnecting={voice.isConnecting}
        currentUser={currentUser}
        participants={voice.connectedPeers}
        isMuted={voice.isMuted}
        isDeafened={voice.isDeafened}
        isSpeaking={voice.isSpeaking}
        audioLevel={voice.audioLevel}
        activeRoomCode={voice.activeRoomCode}
        activeNoiseEngine={voice.activeNoiseEngine}
        noiseMode={voice.noiseMode}
        onChangeNoiseMode={voice.setNoiseMode}
        voiceInputMode={voice.voiceInputMode}
        onChangeVoiceInputMode={voice.setVoiceInputMode}
        isPttPressed={voice.isPttPressed}
        pttKeyLabel={voice.pttKeyConfig.label}
        micMonitorEnabled={voice.micMonitorEnabled}
        onToggleMicMonitor={() => voice.setMicMonitorEnabled(!voice.micMonitorEnabled)}
        onSetPeerVolume={voice.setPeerVolume}
        onToggleLocalMutePeer={voice.toggleLocalMutePeer}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onToggleMute={voice.toggleMute}
        onToggleDeafen={voice.toggleDeafen}
        onCreateRoom={voice.createRoom}
        onJoinFriend={voice.joinFriendRoom}
        onLeaveRoom={voice.leaveOrEndRoom}
        roomNotification={voice.roomNotification}
        onClearNotification={voice.clearRoomNotification}
      />

      <ChatPanel
        inRoom={voice.inRoom}
        currentUser={currentUser}
        participants={voice.connectedPeers}
        messages={messages}
        onSendMessage={handleSendMessage}
        onSetPeerVolume={voice.setPeerVolume}
        onToggleLocalMutePeer={voice.toggleLocalMutePeer}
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
