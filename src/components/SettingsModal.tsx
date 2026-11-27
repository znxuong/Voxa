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
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 select-none">
      <div className="studio-card rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden max-h-[88vh] animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4 border-b border-studio-border flex items-center justify-between bg-studio-sidebar">
          <div className="flex items-center gap-2.5 text-white font-bold text-sm">
            <Sliders className="w-4 h-4 text-emerald-400" />
            <span>{t('settings.title')}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-studio-muted hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-studio-border bg-studio-sidebar/60 px-6 gap-6 text-xs">
          <button
            onClick={() => setActiveTab('audio')}
            className={`py-3 flex items-center gap-2 border-b-2 font-semibold transition-colors ${
              activeTab === 'audio'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-studio-muted hover:text-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" /> {t('settings.tabAudio')}
          </button>
          <button
            onClick={() => setActiveTab('network')}
            className={`py-3 flex items-center gap-2 border-b-2 font-semibold transition-colors ${
              activeTab === 'network'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-studio-muted hover:text-white'
            }`}
          >
            <Server className="w-3.5 h-3.5" /> {t('settings.tabNetwork')}
          </button>
          <button
            onClick={() => setActiveTab('system')}
            className={`py-3 flex items-center gap-2 border-b-2 font-semibold transition-colors ${
              activeTab === 'system'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-studio-muted hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" /> {t('settings.tabSystem')}
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {activeTab === 'audio' && (
            <>
              {/* Device Selection */}
              <div className="space-y-3">
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={onRefreshDevices}
                    className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> {t('settings.refreshDevices')}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-studio-muted flex items-center gap-1.5">
                      <Mic className="w-3.5 h-3.5 text-emerald-400" /> {t('settings.inputDevice')}
                    </label>
                    <select
                      value={selectedInputId}
                      onChange={(e) => onSelectInputDevice(e.target.value)}
                      className="w-full bg-studio-bg border border-studio-border focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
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
                    <label className="text-[11px] font-medium text-studio-muted flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 text-sky-400" /> {t('settings.outputDevice')}
                    </label>
                    <select
                      value={selectedOutputId}
                      onChange={(e) => onSelectOutputDevice(e.target.value)}
                      className="w-full bg-studio-bg border border-studio-border focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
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

              {/* AI Noise Suppression Selector */}
              <div className="bg-studio-bg/60 border border-studio-border rounded-2xl p-4 space-y-3">
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" /> {t('settings.aiDenoiseTitle')}
                  </h4>
                  <p className="text-[11px] text-studio-muted mt-0.5">{t('settings.aiDenoiseDesc')}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {noiseModes.map((m) => {
                    const active = noiseMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeNoiseMode(m.id)}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-studio-surface/60 border-studio-border text-gray-300 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold">{m.title}</span>
                          {active && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        </div>
                        <p className="text-[10px] text-studio-muted leading-relaxed">{m.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* DSP Filters */}
              <div className="bg-studio-bg/60 border border-studio-border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-white">{t('settings.dspFilters')}</h4>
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
                          ? 'bg-emerald-500/10 border-emerald-500/35 text-white'
                          : 'bg-studio-surface/50 border-studio-border text-gray-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-xs font-semibold">{item.title}</span>
                        {item.active && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <p className="text-[10px] text-studio-muted">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Mode + Live Test */}
              <div className="bg-studio-bg/60 border border-studio-border rounded-2xl p-4 space-y-4">
                <h4 className="text-xs font-bold text-white">{t('settings.inputMode')}</h4>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onVoiceInputModeChange('vad')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      voiceInputMode === 'vad'
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-studio-surface/60 border-studio-border text-gray-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold">{t('settings.vadTitle')}</span>
                      {voiceInputMode === 'vad' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    </div>
                    <p className="text-[10px] text-studio-muted">{t('settings.vadDesc')}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onVoiceInputModeChange('ptt')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      voiceInputMode === 'ptt'
                        ? 'bg-sky-500/15 border-sky-400 text-white'
                        : 'bg-studio-surface/60 border-studio-border text-gray-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold">{t('settings.pttTitle')}</span>
                      {voiceInputMode === 'ptt' && <Check className="w-3.5 h-3.5 text-sky-400" />}
                    </div>
                    <p className="text-[10px] text-studio-muted">{t('settings.pttDesc')}</p>
                  </button>
                </div>

                {voiceInputMode === 'ptt' ? (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-studio-surface border border-studio-border">
                    <span className="text-xs font-medium text-white flex items-center gap-2">
                      <Keyboard className="w-4 h-4 text-sky-400" /> {t('settings.pttKey')}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 font-mono text-xs border border-sky-500/30">
                        {pttKeyConfig.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsRecordingPtt(true)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                          isRecordingPtt
                            ? 'bg-amber-400 text-slate-950 animate-pulse'
                            : 'bg-white/10 hover:bg-white/15 text-white'
                        }`}
                      >
                        {isRecordingPtt ? t('settings.pttListening') : t('settings.pttSetKey')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-300 font-medium">{t('settings.vadSensitivity')}</span>
                      <span className="font-mono text-emerald-400">{vadThreshold}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="45"
                      step="1"
                      value={vadThreshold}
                      onChange={(e) => onVadThresholdChange(Number(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer h-1.5"
                    />
                    <p className="text-[10px] text-studio-muted">{t('settings.vadSensitivityDesc')}</p>
                  </div>
                )}

                {/* Live Meter + Self Monitor */}
                <div className="pt-2 border-t border-studio-border space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-studio-muted">{t('settings.liveTest')}</span>
                    <div className="flex items-center gap-2">
                      <span className={isSpeaking ? 'text-emerald-400 font-semibold' : 'text-studio-muted'}>
                        {isSpeaking ? t('settings.soundDetected') : t('settings.soundSilent')}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleMicMonitor(!micMonitorEnabled)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                          micMonitorEnabled
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                            : 'bg-white/5 border-studio-border text-gray-300 hover:text-white'
                        }`}
                      >
                        {micMonitorEnabled ? t('settings.micMonitorStop') : t('settings.micMonitor')}
                      </button>
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-studio-bg rounded-full overflow-hidden border border-studio-border">
                    <div
                      className={`h-full transition-all duration-75 ${
                        isSpeaking ? 'bg-emerald-400' : 'bg-slate-600'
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
              <div className="bg-studio-bg/60 border border-studio-border rounded-2xl p-4 space-y-2">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-emerald-400" /> {t('settings.networkTitle')}
                </h4>
                <p className="text-xs text-studio-muted leading-relaxed">
                  {t('settings.networkDesc')}
                </p>
              </div>

              <div className="bg-studio-bg/60 border border-studio-border rounded-2xl p-4 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-white">{t('settings.turnToggle')}</div>
                    <div className="text-[11px] text-studio-muted">{t('settings.turnToggleDesc')}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={turnEnabled}
                    onChange={(e) => setTurnEnabled(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500 cursor-pointer"
                  />
                </label>

                {turnEnabled && (
                  <div className="space-y-3 pt-2 border-t border-studio-border">
                    <div className="space-y-1">
                      <label className="text-[11px] text-studio-muted">{t('settings.turnUrl')}</label>
                      <input
                        type="text"
                        value={turnUrls}
                        onChange={(e) => setTurnUrls(e.target.value)}
                        placeholder="turn:your-server.com:3478"
                        className="w-full bg-studio-surface border border-studio-border focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-studio-muted">{t('settings.turnUser')}</label>
                        <input
                          type="text"
                          value={turnUser}
                          onChange={(e) => setTurnUser(e.target.value)}
                          className="w-full bg-studio-surface border border-studio-border focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-studio-muted">{t('settings.turnPass')}</label>
                        <input
                          type="password"
                          value={turnPass}
                          onChange={(e) => setTurnPass(e.target.value)}
                          className="w-full bg-studio-surface border border-studio-border focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  {networkSaved && (
                    <span className="text-xs text-emerald-400 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> OK
                    </span>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
                  >
                    {t('settings.saveNetwork')}
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeTab === 'system' && (
            <div className="space-y-4">
              {/* Language */}
              <div className="bg-studio-bg/60 border border-studio-border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-400" /> {t('settings.languageTitle')}
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  {languages.map((item) => {
                    const active = language === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => setLanguage(item.code)}
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-studio-surface/60 border-studio-border text-gray-300 hover:border-white/20'
                        }`}
                      >
                        <span>{item.nativeName}</span>
                        {active && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RAM Monitor */}
              <div className="bg-studio-bg/60 border border-studio-border rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-emerald-400" /> {t('settings.ramMonitor')}
                    </h4>
                    <p className="text-[11px] text-studio-muted mt-0.5">{t('settings.ramDesc')}</p>
                  </div>
                  <div className="text-right font-mono shrink-0 ml-4">
                    <div className="text-xl font-bold text-emerald-400">
                      {realRamUsageMb.toFixed(1)} MB
                    </div>
                    <div className="text-[10px] text-studio-muted">{APP_CONFIG.name}</div>
                  </div>
                </div>

                <label className="flex items-center justify-between pt-2 border-t border-studio-border cursor-pointer">
                  <span className="text-xs text-gray-300">{t('settings.showRamBadge')}</span>
                  <input
                    type="checkbox"
                    checked={showRamBadge}
                    onChange={(e) => onToggleRamBadge(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500 cursor-pointer"
                  />
                </label>
              </div>

              {/* Quick Profile Shortcut */}
              <div className="bg-studio-bg/60 border border-studio-border rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <UserIcon className="w-4 h-4 text-sky-400" />
                  <span>{t('profile.title')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfileModal();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors"
                >
                  {t('settings.editProfile')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-studio-border bg-studio-sidebar flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
          >
            {t('settings.done')}
          </button>
        </div>
      </div>
    </div>
  );
};
