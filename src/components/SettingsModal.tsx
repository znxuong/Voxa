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
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-[#1B1C24] border border-white/[0.09] rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden max-h-[88vh] animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.07] flex items-center justify-between bg-[#16171E]">
          <div className="flex items-center gap-2.5 text-white font-bold text-[16px]">
            <Sliders className="w-5 h-5 text-[#5B61F6]" />
            <span>{t('settings.title')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#8E92A4] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/[0.07] bg-[#16171E]/60 px-6 gap-6 text-[13.5px]">
          <button
            type="button"
            onClick={() => setActiveTab('audio')}
            className={`py-3 flex items-center gap-2 border-b-2 font-semibold transition-colors ${
              activeTab === 'audio'
                ? 'border-[#5B61F6] text-white'
                : 'border-transparent text-[#8E92A4] hover:text-white'
            }`}
          >
            <Mic className="w-4 h-4" /> {t('settings.tabAudio')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('network')}
            className={`py-3 flex items-center gap-2 border-b-2 font-semibold transition-colors ${
              activeTab === 'network'
                ? 'border-[#5B61F6] text-white'
                : 'border-transparent text-[#8E92A4] hover:text-white'
            }`}
          >
            <Server className="w-4 h-4" /> {t('settings.tabNetwork')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('system')}
            className={`py-3 flex items-center gap-2 border-b-2 font-semibold transition-colors ${
              activeTab === 'system'
                ? 'border-[#5B61F6] text-white'
                : 'border-transparent text-[#8E92A4] hover:text-white'
            }`}
          >
            <Cpu className="w-4 h-4" /> {t('settings.tabSystem')}
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {activeTab === 'audio' && (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={onRefreshDevices}
                    className="text-[12.5px] font-medium text-[#5B61F6] hover:underline flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> {t('settings.refreshDevices')}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-medium text-[#D1D5DB] flex items-center gap-1.5">
                      <Mic className="w-4 h-4 text-[#5B61F6]" /> {t('settings.inputDevice')}
                    </label>
                    <select
                      value={selectedInputId}
                      onChange={(e) => onSelectInputDevice(e.target.value)}
                      className="w-full bg-[#13141A] border border-white/[0.08] focus:border-[#5B61F6] rounded-xl px-3 py-2.5 text-[13.5px] text-white outline-none"
                    >
                      <option value="default">{t('settings.defaultDevice')}</option>
                      {inputDevices.map((d) => (
                        <option key={d.deviceId} value={d.deviceId}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-medium text-[#D1D5DB] flex items-center gap-1.5">
                      <Volume2 className="w-4 h-4 text-[#5EEAD4]" /> {t('settings.outputDevice')}
                    </label>
                    <select
                      value={selectedOutputId}
                      onChange={(e) => onSelectOutputDevice(e.target.value)}
                      className="w-full bg-[#13141A] border border-white/[0.08] focus:border-[#5B61F6] rounded-xl px-3 py-2.5 text-[13.5px] text-white outline-none"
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

              <div className="bg-[#13141A] border border-white/[0.07] rounded-2xl p-4 space-y-3">
                <div>
                  <h4 className="text-[14px] font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#34D399]" /> {t('settings.aiDenoiseTitle')}
                  </h4>
                  <p className="text-[12.5px] text-[#8E92A4] mt-0.5">{t('settings.aiDenoiseDesc')}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {noiseModes.map((m) => {
                    const active = noiseMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeNoiseMode(m.id)}
                        className={`p-3.5 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-[#5B61F6]/15 border-[#5B61F6] text-white'
                            : 'bg-[#1E1F29] border-white/[0.06] text-[#D1D5DB] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[13.5px] font-semibold">{m.title}</span>
                          {active && <Check className="w-4 h-4 text-[#5B61F6]" />}
                        </div>
                        <p className="text-[12px] text-[#8E92A4] leading-relaxed">{m.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#13141A] border border-white/[0.07] rounded-2xl p-4 space-y-3">
                <h4 className="text-[14px] font-bold text-white">{t('settings.dspFilters')}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        item.active
                          ? 'bg-[#34D399]/10 border-[#34D399]/50 text-white'
                          : 'bg-[#1E1F29] border-white/[0.06] text-[#8E92A4]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-[13px] font-semibold">{item.title}</span>
                        {item.active && <Check className="w-4 h-4 text-[#34D399]" />}
                      </div>
                      <p className="text-[12px] text-[#8E92A4]">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#13141A] border border-white/[0.07] rounded-2xl p-4 space-y-4">
                <h4 className="text-[14px] font-bold text-white">{t('settings.inputMode')}</h4>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onVoiceInputModeChange('vad')}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      voiceInputMode === 'vad'
                        ? 'bg-[#5B61F6]/15 border-[#5B61F6] text-white'
                        : 'bg-[#1E1F29] border-white/[0.06] text-[#8E92A4]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[13.5px] font-semibold">{t('settings.vadTitle')}</span>
                      {voiceInputMode === 'vad' && <Check className="w-4 h-4 text-[#5B61F6]" />}
                    </div>
                    <p className="text-[12px] text-[#8E92A4]">{t('settings.vadDesc')}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onVoiceInputModeChange('ptt')}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      voiceInputMode === 'ptt'
                        ? 'bg-[#5B61F6]/15 border-[#5B61F6] text-white'
                        : 'bg-[#1E1F29] border-white/[0.06] text-[#8E92A4]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[13.5px] font-semibold">{t('settings.pttTitle')}</span>
                      {voiceInputMode === 'ptt' && <Check className="w-4 h-4 text-[#5B61F6]" />}
                    </div>
                    <p className="text-[12px] text-[#8E92A4]">{t('settings.pttDesc')}</p>
                  </button>
                </div>

                {voiceInputMode === 'ptt' ? (
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#1E1F29] border border-white/[0.07]">
                    <span className="text-[13.5px] font-medium text-white flex items-center gap-2">
                      <Keyboard className="w-4 h-4 text-[#5B61F6]" /> {t('settings.pttKey')}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-lg bg-[#5B61F6]/20 text-[#A5B4FC] font-semibold text-[13px]">
                        {pttKeyConfig.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsRecordingPtt(true)}
                        className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold ${
                          isRecordingPtt
                            ? 'bg-[#F59E0B] text-[#13141A] animate-pulse'
                            : 'bg-[#262835] hover:bg-white/15 text-white'
                        }`}
                      >
                        {isRecordingPtt ? t('settings.pttListening') : t('settings.pttSetKey')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#D1D5DB] font-medium">{t('settings.vadSensitivity')}</span>
                      <span className="font-semibold text-[#5EEAD4]">{vadThreshold}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="45"
                      step="1"
                      value={vadThreshold}
                      onChange={(e) => onVadThresholdChange(Number(e.target.value))}
                      className="w-full accent-[#5B61F6] cursor-pointer h-1.5"
                    />
                    <p className="text-[12px] text-[#8E92A4]">{t('settings.vadSensitivityDesc')}</p>
                  </div>
                )}

                <div className="pt-3 border-t border-white/[0.07] space-y-2.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[#8E92A4]">{t('settings.liveTest')}</span>
                    <div className="flex items-center gap-3">
                      <span className={isSpeaking ? 'text-[#34D399] font-semibold' : 'text-[#8E92A4]'}>
                        {isSpeaking ? t('settings.soundDetected') : t('settings.soundSilent')}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleMicMonitor(!micMonitorEnabled)}
                        className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold transition-colors ${
                          micMonitorEnabled
                            ? 'bg-[#34D399] text-[#0F172A]'
                            : 'bg-[#262835] text-[#D1D5DB] hover:text-white'
                        }`}
                      >
                        {micMonitorEnabled ? t('settings.micMonitorStop') : t('settings.micMonitor')}
                      </button>
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-[#1E1F29] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-75 ${
                        isSpeaking ? 'bg-[#34D399]' : 'bg-[#5B61F6]/60'
                      }`}
                      style={{ width: `${Math.min(100, audioLevel)}%` }}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'network' && (
            <form onSubmit={handleSaveTurn} className="space-y-4">
              <div className="bg-[#13141A] border border-white/[0.07] rounded-2xl p-4 space-y-2">
                <h4 className="text-[14px] font-bold text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-[#34D399]" /> {t('settings.networkTitle')}
                </h4>
                <p className="text-[13px] text-[#8E92A4] leading-relaxed">
                  {t('settings.networkDesc')}
                </p>
              </div>

              <div className="bg-[#13141A] border border-white/[0.07] rounded-2xl p-4 space-y-3">
                <label className="flex items-center justify-between cursor-pointer gap-3">
                  <div>
                    <div className="text-[13.5px] font-semibold text-white">{t('settings.turnToggle')}</div>
                    <div className="text-[12.5px] text-[#8E92A4]">{t('settings.turnToggleDesc')}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={turnEnabled}
                    onChange={(e) => setTurnEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#5B61F6] cursor-pointer shrink-0"
                  />
                </label>

                {turnEnabled && (
                  <div className="space-y-3 pt-2 border-t border-white/[0.07]">
                    <div className="space-y-1">
                      <label className="text-[12.5px] text-[#8E92A4]">{t('settings.turnUrl')}</label>
                      <input
                        type="text"
                        value={turnUrls}
                        onChange={(e) => setTurnUrls(e.target.value)}
                        placeholder="turn:your-server.com:3478"
                        className="w-full bg-[#1E1F29] border border-white/[0.08] focus:border-[#5B61F6] rounded-xl px-3 py-2 text-[13.5px] text-white outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[12.5px] text-[#8E92A4]">{t('settings.turnUser')}</label>
                        <input
                          type="text"
                          value={turnUser}
                          onChange={(e) => setTurnUser(e.target.value)}
                          className="w-full bg-[#1E1F29] border border-white/[0.08] focus:border-[#5B61F6] rounded-xl px-3 py-2 text-[13.5px] text-white outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[12.5px] text-[#8E92A4]">{t('settings.turnPass')}</label>
                        <input
                          type="password"
                          value={turnPass}
                          onChange={(e) => setTurnPass(e.target.value)}
                          className="w-full bg-[#1E1F29] border border-white/[0.08] focus:border-[#5B61F6] rounded-xl px-3 py-2 text-[13.5px] text-white outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  {networkSaved && (
                    <span className="text-[13px] text-[#34D399] flex items-center gap-1">
                      <Check className="w-4 h-4" /> Đã lưu
                    </span>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#5B61F6] hover:bg-[#4F55E6] text-white font-semibold text-[13px] transition-colors"
                  >
                    {t('settings.saveNetwork')}
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeTab === 'system' && (
            <div className="space-y-4">
              <div className="bg-[#13141A] border border-white/[0.07] rounded-2xl p-4 space-y-3">
                <h4 className="text-[14px] font-bold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#5B61F6]" /> {t('settings.languageTitle')}
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  {languages.map((item) => {
                    const active = language === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => setLanguage(item.code)}
                        className={`p-3 rounded-xl border flex items-center justify-between text-[13.5px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#5B61F6]/15 border-[#5B61F6] text-white'
                            : 'bg-[#1E1F29] border-white/[0.06] text-[#D1D5DB] hover:border-white/20'
                        }`}
                      >
                        <span>{item.nativeName}</span>
                        {active && <Check className="w-4 h-4 text-[#5B61F6]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#13141A] border border-white/[0.07] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-[14px] font-bold text-white flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-[#34D399]" /> {t('settings.ramMonitor')}
                    </h4>
                    <p className="text-[12.5px] text-[#8E92A4] mt-0.5">{t('settings.ramDesc')}</p>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <div className="text-xl font-bold text-[#34D399]">
                      {realRamUsageMb.toFixed(1)} MB
                    </div>
                    <div className="text-[12px] text-[#8E92A4]">{APP_CONFIG.name}</div>
                  </div>
                </div>

                <label className="flex items-center justify-between pt-2 border-t border-white/[0.07] cursor-pointer">
                  <span className="text-[13px] text-[#D1D5DB]">{t('settings.showRamBadge')}</span>
                  <input
                    type="checkbox"
                    checked={showRamBadge}
                    onChange={(e) => onToggleRamBadge(e.target.checked)}
                    className="w-4 h-4 accent-[#5B61F6] cursor-pointer"
                  />
                </label>
              </div>

              <div className="bg-[#13141A] border border-white/[0.07] rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-white">
                  <UserIcon className="w-4 h-4 text-[#5EEAD4]" />
                  <span>{t('profile.title')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfileModal();
                  }}
                  className="px-4 py-2 rounded-xl bg-[#242530] hover:bg-[#2E303E] text-white text-[13px] font-semibold transition-colors"
                >
                  {t('settings.editProfile')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/[0.07] bg-[#16171E] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#5B61F6] hover:bg-[#4F55E6] text-white font-semibold text-[13.5px] transition-colors"
          >
            {t('settings.done')}
          </button>
        </div>
      </div>
    </div>
  );
};
