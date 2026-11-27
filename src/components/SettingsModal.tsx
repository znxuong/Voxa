import React, { useState, useEffect } from 'react';
import {
  Check,
  Cpu,
  Globe,
  Keyboard,
  Mic,
  RefreshCw,
  Server,
  ShieldCheck,
  Sliders,
  User as UserIcon,
  Volume2,
  X,
} from 'lucide-react';
import {
  AudioDevice,
  NoiseSuppressionMode,
  PttKeyConfig,
  TurnServerConfig,
  VoiceInputMode,
} from '../types';
import { APP_CONFIG } from '../config/appConfig';
import { useLanguage } from '../i18n';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  inputDevices: AudioDevice[];
  outputDevices: AudioDevice[];
  selectedInputId: string;
  selectedOutputId: string;
  onSelectInputDevice: (id: string) => void;
  onSelectOutputDevice: (id: string) => void;
  onRefreshDevices: () => void;
  noiseMode: NoiseSuppressionMode;
  onChangeNoiseMode: (mode: NoiseSuppressionMode) => void;
  highPassFilter: boolean;
  onToggleHighPass: (val: boolean) => void;
  echoCancellation: boolean;
  onToggleEcho: (val: boolean) => void;
  autoGainControl: boolean;
  onToggleAutoGain: (val: boolean) => void;
  antiClipLimiter: boolean;
  onToggleAntiClip: (val: boolean) => void;
  voiceInputMode: VoiceInputMode;
  onVoiceInputModeChange: (mode: VoiceInputMode) => void;
  pttKeyConfig: PttKeyConfig;
  onPttKeyChange: (cfg: PttKeyConfig) => void;
  vadThreshold: number;
  onVadThresholdChange: (val: number) => void;
  audioLevel: number;
  isSpeaking: boolean;
  micMonitorEnabled: boolean;
  onToggleMicMonitor: (val: boolean) => void;
  turnConfig: TurnServerConfig;
  onSaveTurnConfig: (cfg: TurnServerConfig) => void;
  realRamUsageMb: number;
  showRamBadge: boolean;
  onToggleRamBadge: (val: boolean) => void;
  onOpenProfileModal: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  inputDevices,
  outputDevices,
  selectedInputId,
  selectedOutputId,
  onSelectInputDevice,
  onSelectOutputDevice,
  onRefreshDevices,
  noiseMode,
  onChangeNoiseMode,
  highPassFilter,
  onToggleHighPass,
  echoCancellation,
  onToggleEcho,
  autoGainControl,
  onToggleAutoGain,
  antiClipLimiter,
  onToggleAntiClip,
  voiceInputMode,
  onVoiceInputModeChange,
  pttKeyConfig,
  onPttKeyChange,
  vadThreshold,
  onVadThresholdChange,
  audioLevel,
  isSpeaking,
  micMonitorEnabled,
  onToggleMicMonitor,
  turnConfig,
  onSaveTurnConfig,
  realRamUsageMb,
  showRamBadge,
  onToggleRamBadge,
  onOpenProfileModal,
}) => {
  const { language, setLanguage, languages, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'audio' | 'network' | 'system'>('audio');
  const [isRecordingPtt, setIsRecordingPtt] = useState(false);

  const [turnEnabled, setTurnEnabled] = useState(turnConfig.enabled);
  const [turnUrls, setTurnUrls] = useState(turnConfig.urls);
  const [turnUser, setTurnUser] = useState(turnConfig.username);
  const [turnPass, setTurnPass] = useState(turnConfig.credential);
  const [networkSaved, setNetworkSaved] = useState(false);

  useEffect(() => {
    setTurnEnabled(turnConfig.enabled);
    setTurnUrls(turnConfig.urls);
    setTurnUser(turnConfig.username);
    setTurnPass(turnConfig.credential);
  }, [turnConfig, isOpen]);

  useEffect(() => {
    if (!isRecordingPtt) return;
    const handleKeyRecord = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      let label = e.code;
      if (e.code === 'Space') label = 'Space';
      else if (e.code === 'CapsLock') label = 'CapsLock';
      else if (e.code.startsWith('Control')) label = 'Ctrl';
      else if (e.code.startsWith('Alt')) label = 'Alt';
      else if (e.code.startsWith('Shift')) label = 'Shift';
      else if (e.code.startsWith('Key')) label = e.code.slice(3);
      else if (e.code.startsWith('Digit')) label = e.code.slice(5);
      onPttKeyChange({ code: e.code, label });
      setIsRecordingPtt(false);
    };
    window.addEventListener('keydown', handleKeyRecord, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyRecord, { capture: true });
  }, [isRecordingPtt, onPttKeyChange]);

  if (!isOpen) return null;

  const noiseModes: { id: NoiseSuppressionMode; title: string; desc: string }[] = [
    { id: 'gtcrn', title: t('settings.modeGtcrnTitle'), desc: t('settings.modeGtcrnDesc') },
    { id: 'rnnoise', title: t('settings.modeRnnoiseTitle'), desc: t('settings.modeRnnoiseDesc') },
    { id: 'webrtc', title: t('settings.modeWebrtcTitle'), desc: t('settings.modeWebrtcDesc') },
    { id: 'off', title: t('settings.modeOffTitle'), desc: t('settings.modeOffDesc') },
  ];

  const handleSaveTurn = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveTurnConfig({
      enabled: turnEnabled,
      urls: turnUrls.trim(),
      username: turnUser.trim(),
      credential: turnPass,
    });
    setNetworkSaved(true);
    setTimeout(() => setNetworkSaved(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-[2px] flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-[#181B24] border border-[#2D3344] rounded-lg w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden max-h-[86vh] animate-fade-in">
        {/* Header */}
        <div className="h-12 px-4 border-b border-[#262B38] flex items-center justify-between bg-[#14161D] shrink-0">
          <div className="flex items-center gap-2 text-[#F1F5F9] font-semibold text-[14px]">
            <Sliders className="w-4 h-4 text-[#60A5FA]" />
            <span>{t('settings.title')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#262B38] bg-[#14161D] px-4 gap-5 text-[13px] shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('audio')}
            className={`py-2.5 flex items-center gap-1.5 border-b-2 font-medium transition-colors ${
              activeTab === 'audio'
                ? 'border-[#3B82F6] text-[#F1F5F9]'
                : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Mic className="w-3.5 h-3.5" /> {t('settings.tabAudio')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('network')}
            className={`py-2.5 flex items-center gap-1.5 border-b-2 font-medium transition-colors ${
              activeTab === 'network'
                ? 'border-[#3B82F6] text-[#F1F5F9]'
                : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Server className="w-3.5 h-3.5" /> {t('settings.tabNetwork')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('system')}
            className={`py-2.5 flex items-center gap-1.5 border-b-2 font-medium transition-colors ${
              activeTab === 'system'
                ? 'border-[#3B82F6] text-[#F1F5F9]'
                : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" /> {t('settings.tabSystem')}
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5 overflow-y-auto">
          {activeTab === 'audio' && (
            <>
              <div className="space-y-2.5">
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={onRefreshDevices}
                    className="text-[12px] font-medium text-[#60A5FA] hover:underline flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> {t('settings.refreshDevices')}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[12px] font-medium text-[#CBD5E1] flex items-center gap-1.5">
                      <Mic className="w-3.5 h-3.5 text-[#60A5FA]" /> {t('settings.inputDevice')}
                    </label>
                    <select
                      value={selectedInputId}
                      onChange={(e) => onSelectInputDevice(e.target.value)}
                      className="w-full h-9 bg-[#12141A] border border-[#2C3140] focus:border-[#3B82F6] rounded-md px-2.5 text-[12.5px] text-[#F1F5F9] outline-none"
                    >
                      <option value="default">{t('settings.defaultDevice')}</option>
                      {inputDevices.map((d) => (
                        <option key={d.deviceId} value={d.deviceId}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[12px] font-medium text-[#CBD5E1] flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 text-[#4ADE80]" /> {t('settings.outputDevice')}
                    </label>
                    <select
                      value={selectedOutputId}
                      onChange={(e) => onSelectOutputDevice(e.target.value)}
                      className="w-full h-9 bg-[#12141A] border border-[#2C3140] focus:border-[#3B82F6] rounded-md px-2.5 text-[12.5px] text-[#F1F5F9] outline-none"
                    >
                      <option value="default">{t('settings.defaultDevice')}</option>
                      {outputDevices.map((d) => (
                        <option key={d.deviceId} value={d.deviceId}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="bg-[#12141A] border border-[#282D3B] rounded-lg p-3.5 space-y-2.5">
                <div>
                  <h4 className="text-[13px] font-semibold text-[#F1F5F9] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#22C55E]" /> {t('settings.aiDenoiseTitle')}
                  </h4>
                  <p className="text-[12px] text-[#94A3B8] mt-0.5">{t('settings.aiDenoiseDesc')}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {noiseModes.map((m) => {
                    const active = noiseMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeNoiseMode(m.id)}
                        className={`p-2.5 rounded-md border text-left transition-colors ${
                          active
                            ? 'bg-[#202A3E] border-[#3B82F6] text-white'
                            : 'bg-[#181B24] border-[#282D3B] text-[#CBD5E1] hover:border-[#3A4154]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-[12.5px] font-semibold text-[#F1F5F9]">{m.title}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#60A5FA]" />}
                        </div>
                        <p className="text-[11.5px] text-[#8E98AC] leading-snug">{m.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#12141A] border border-[#282D3B] rounded-lg p-3.5 space-y-2.5">
                <h4 className="text-[13px] font-semibold text-[#F1F5F9]">{t('settings.dspFilters')}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    {
                      active: highPassFilter,
                      onToggle: () => onToggleHighPass(!highPassFilter),
                      title: t('settings.highPass'),
                      desc: t('settings.highPassDesc'),
                    },
                    {
                      active: echoCancellation,
                      onToggle: () => onToggleEcho(!echoCancellation),
                      title: t('settings.echoCancellation'),
                      desc: t('settings.echoDesc'),
                    },
                    {
                      active: autoGainControl,
                      onToggle: () => onToggleAutoGain(!autoGainControl),
                      title: t('settings.autoGain'),
                      desc: t('settings.autoGainDesc'),
                    },
                    {
                      active: antiClipLimiter,
                      onToggle: () => onToggleAntiClip(!antiClipLimiter),
                      title: t('settings.antiClip'),
                      desc: t('settings.antiClipDesc'),
                    },
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={item.onToggle}
                      className={`p-2.5 rounded-md border text-left transition-colors ${
                        item.active
                          ? 'bg-[#17261E] border-[#22C55E]/45 text-white'
                          : 'bg-[#181B24] border-[#282D3B] text-[#94A3B8]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-[12.5px] font-medium text-[#F1F5F9]">{item.title}</span>
                        {item.active && <Check className="w-3.5 h-3.5 text-[#4ADE80]" />}
                      </div>
                      <p className="text-[11.5px] text-[#8E98AC]">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#12141A] border border-[#282D3B] rounded-lg p-3.5 space-y-3">
                <h4 className="text-[13px] font-semibold text-[#F1F5F9]">{t('settings.inputMode')}</h4>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onVoiceInputModeChange('vad')}
                    className={`p-2.5 rounded-md border text-left transition-colors ${
                      voiceInputMode === 'vad'
                        ? 'bg-[#202A3E] border-[#3B82F6] text-white'
                        : 'bg-[#181B24] border-[#282D3B] text-[#94A3B8]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-[12.5px] font-semibold text-[#F1F5F9]">{t('settings.vadTitle')}</span>
                      {voiceInputMode === 'vad' && <Check className="w-3.5 h-3.5 text-[#60A5FA]" />}
                    </div>
                    <p className="text-[11.5px] text-[#8E98AC]">{t('settings.vadDesc')}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onVoiceInputModeChange('ptt')}
                    className={`p-2.5 rounded-md border text-left transition-colors ${
                      voiceInputMode === 'ptt'
                        ? 'bg-[#202A3E] border-[#3B82F6] text-white'
                        : 'bg-[#181B24] border-[#282D3B] text-[#94A3B8]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-[12.5px] font-semibold text-[#F1F5F9]">{t('settings.pttTitle')}</span>
                      {voiceInputMode === 'ptt' && <Check className="w-3.5 h-3.5 text-[#60A5FA]" />}
                    </div>
                    <p className="text-[11.5px] text-[#8E98AC]">{t('settings.pttDesc')}</p>
                  </button>
                </div>

                {voiceInputMode === 'ptt' ? (
                  <div className="flex items-center justify-between p-2.5 rounded-md bg-[#181B24] border border-[#282D3B]">
                    <span className="text-[12.5px] font-medium text-[#F1F5F9] flex items-center gap-2">
                      <Keyboard className="w-4 h-4 text-[#60A5FA]" /> {t('settings.pttKey')}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded bg-[#3B82F6]/20 text-[#93C5FD] font-mono-code font-semibold text-[12px]">
                        {pttKeyConfig.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsRecordingPtt(true)}
                        className={`h-7 px-3 rounded text-[12px] font-medium ${
                          isRecordingPtt
                            ? 'bg-[#F59E0B] text-[#111318] animate-pulse'
                            : 'bg-[#232735] hover:bg-[#2E3446] border border-[#343B4E] text-[#F1F5F9]'
                        }`}
                      >
                        {isRecordingPtt ? t('settings.pttListening') : t('settings.pttSetKey')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[#CBD5E1] font-medium">{t('settings.vadSensitivity')}</span>
                      <span className="font-mono-code text-[#60A5FA] font-semibold">{vadThreshold}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="45"
                      step="1"
                      value={vadThreshold}
                      onChange={(e) => onVadThresholdChange(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                    <p className="text-[11.5px] text-[#8E98AC]">{t('settings.vadSensitivityDesc')}</p>
                  </div>
                )}

                <div className="pt-2.5 border-t border-[#262B38] space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#A8B1C2]">{t('settings.liveTest')}</span>
                    <div className="flex items-center gap-2.5">
                      <span className={isSpeaking ? 'text-[#4ADE80] font-medium' : 'text-[#8E98AC]'}>
                        {isSpeaking ? t('settings.soundDetected') : t('settings.soundSilent')}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleMicMonitor(!micMonitorEnabled)}
                        className={`h-7 px-2.5 rounded text-[12px] font-medium transition-colors ${
                          micMonitorEnabled
                            ? 'bg-[#22C55E] text-[#111318]'
                            : 'bg-[#232735] hover:bg-[#2E3446] border border-[#343B4E] text-[#F1F5F9]'
                        }`}
                      >
                        {micMonitorEnabled ? t('settings.micMonitorStop') : t('settings.micMonitor')}
                      </button>
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-[#1D202A] rounded overflow-hidden">
                    <div
                      className={`h-full transition-all duration-75 ${
                        isSpeaking ? 'bg-[#22C55E]' : 'bg-[#3B82F6]'
                      }`}
                      style={{ width: `${Math.min(100, audioLevel)}%` }}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'network' && (
            <form onSubmit={handleSaveTurn} className="space-y-3.5">
              <div className="bg-[#12141A] border border-[#282D3B] rounded-lg p-3.5 space-y-1.5">
                <h4 className="text-[13.5px] font-semibold text-[#F1F5F9] flex items-center gap-2">
                  <Server className="w-4 h-4 text-[#22C55E]" /> {t('settings.networkTitle')}
                </h4>
                <p className="text-[12px] text-[#94A3B8] leading-relaxed">
                  {t('settings.networkDesc')}
                </p>
              </div>

              <div className="bg-[#12141A] border border-[#282D3B] rounded-lg p-3.5 space-y-3">
                <label className="flex items-center justify-between cursor-pointer gap-3">
                  <div>
                    <div className="text-[13px] font-medium text-[#F1F5F9]">{t('settings.turnToggle')}</div>
                    <div className="text-[11.5px] text-[#8E98AC]">{t('settings.turnToggleDesc')}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={turnEnabled}
                    onChange={(e) => setTurnEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#3B82F6] cursor-pointer shrink-0"
                  />
                </label>

                {turnEnabled && (
                  <div className="space-y-2.5 pt-2.5 border-t border-[#262B38]">
                    <div className="space-y-1">
                      <label className="text-[12px] text-[#CBD5E1]">{t('settings.turnUrl')}</label>
                      <input
                        type="text"
                        value={turnUrls}
                        onChange={(e) => setTurnUrls(e.target.value)}
                        placeholder="turn:your-server.com:3478"
                        className="w-full h-9 bg-[#181B24] border border-[#2C3140] focus:border-[#3B82F6] rounded-md px-3 text-[12.5px] text-[#F1F5F9] outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[12px] text-[#CBD5E1]">{t('settings.turnUser')}</label>
                        <input
                          type="text"
                          value={turnUser}
                          onChange={(e) => setTurnUser(e.target.value)}
                          className="w-full h-9 bg-[#181B24] border border-[#2C3140] focus:border-[#3B82F6] rounded-md px-3 text-[12.5px] text-[#F1F5F9] outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[12px] text-[#CBD5E1]">{t('settings.turnPass')}</label>
                        <input
                          type="password"
                          value={turnPass}
                          onChange={(e) => setTurnPass(e.target.value)}
                          className="w-full h-9 bg-[#181B24] border border-[#2C3140] focus:border-[#3B82F6] rounded-md px-3 text-[12.5px] text-[#F1F5F9] outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-1.5">
                  {networkSaved && (
                    <span className="text-[12px] text-[#4ADE80] flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Đã lưu
                    </span>
                  )}
                  <button
                    type="submit"
                    className="h-8 px-4 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-white font-medium text-[12.5px] transition-colors"
                  >
                    {t('settings.saveNetwork')}
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeTab === 'system' && (
            <div className="space-y-3">
              <div className="bg-[#12141A] border border-[#282D3B] rounded-lg p-3.5 space-y-2.5">
                <h4 className="text-[13.5px] font-semibold text-[#F1F5F9] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#60A5FA]" /> {t('settings.languageTitle')}
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {languages.map((item) => {
                    const active = language === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => setLanguage(item.code)}
                        className={`px-3 py-2 rounded-md border flex items-center justify-between text-[12.5px] font-medium transition-colors ${
                          active
                            ? 'bg-[#202A3E] border-[#3B82F6] text-white'
                            : 'bg-[#181B24] border-[#282D3B] text-[#CBD5E1] hover:border-[#3A4154]'
                        }`}
                      >
                        <span>{item.nativeName}</span>
                        {active && <Check className="w-3.5 h-3.5 text-[#60A5FA]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#12141A] border border-[#282D3B] rounded-lg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-[13.5px] font-semibold text-[#F1F5F9] flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-[#22C55E]" /> {t('settings.ramMonitor')}
                    </h4>
                    <p className="text-[12px] text-[#8E98AC] mt-0.5">{t('settings.ramDesc')}</p>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <div className="font-mono-code text-[16px] font-semibold text-[#4ADE80]">
                      {realRamUsageMb.toFixed(1)} MB
                    </div>
                    <div className="text-[11px] text-[#8E98AC]">{APP_CONFIG.name}</div>
                  </div>
                </div>

                <label className="flex items-center justify-between pt-2.5 border-t border-[#262B38] cursor-pointer">
                  <span className="text-[12.5px] text-[#CBD5E1]">{t('settings.showRamBadge')}</span>
                  <input
                    type="checkbox"
                    checked={showRamBadge}
                    onChange={(e) => onToggleRamBadge(e.target.checked)}
                    className="w-4 h-4 accent-[#3B82F6] cursor-pointer"
                  />
                </label>
              </div>

              <div className="bg-[#12141A] border border-[#282D3B] rounded-lg p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[13px] font-medium text-[#F1F5F9]">
                  <UserIcon className="w-4 h-4 text-[#94A3B8]" />
                  <span>{t('profile.title')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfileModal();
                  }}
                  className="h-8 px-3 rounded-md bg-[#232735] hover:bg-[#2F3548] border border-[#343B4E] text-[#F1F5F9] text-[12.5px] font-medium transition-colors"
                >
                  {t('settings.editProfile')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-[#262B38] bg-[#14161D] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-5 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-[12.5px] transition-colors"
          >
            {t('settings.done')}
          </button>
        </div>
      </div>
    </div>
  );
};
