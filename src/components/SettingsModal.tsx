import React, { useState, useEffect } from 'react';
import {
  Check,
  ChevronDown,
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

type SettingsSection = 'devices' | 'dsp' | 'network' | 'system';

const ToggleSwitch: React.FC<{ checked: boolean; onChange: () => void }> = ({
  checked,
  onChange,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onChange}
    className={`w-8 h-[18px] rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
      checked ? 'bg-[#3B82F6] justify-end' : 'bg-[#2B3142] justify-start'
    }`}
  >
    <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm" />
  </button>
);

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
  const [section, setSection] = useState<SettingsSection>('devices');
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

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRecordingPtt) onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, isRecordingPtt, onClose]);

  if (!isOpen) return null;

  const navItems: { id: SettingsSection; label: string; icon: React.ReactNode }[] = [
    { id: 'devices', label: 'Thiết bị & Thu giọng', icon: <Mic className="w-4 h-4" /> },
    { id: 'dsp', label: 'Lọc ồn & Âm sắc', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'network', label: t('settings.tabNetwork'), icon: <Server className="w-4 h-4" /> },
    { id: 'system', label: t('settings.tabSystem'), icon: <Cpu className="w-4 h-4" /> },
  ];

  const sectionTitles: Record<SettingsSection, string> = {
    devices: 'Thiết bị âm thanh & Chế độ thu giọng',
    dsp: 'Công nghệ tách giọng & Lọc tạp âm',
    network: t('settings.networkTitle'),
    system: 'Giao diện, Hồ sơ & Tài nguyên',
  };

  const noiseModes: {
    id: NoiseSuppressionMode;
    title: string;
    desc: string;
    badge?: string;
  }[] = [
    {
      id: 'gtcrn',
      title: 'AI GTCRN',
      desc: 'Tách giọng sâu, triệt tiếng quạt & bàn phím cơ.',
      badge: 'Khuyên dùng',
    },
    {
      id: 'rnnoise',
      title: 'AI RNNoise SIMD',
      desc: 'Lọc ồn nhẹ CPU, phù hợp máy cấu hình vừa.',
    },
    {
      id: 'webrtc',
      title: 'WebRTC Chuẩn',
      desc: 'Bộ lọc mặc định tích hợp sẵn của Windows.',
    },
    {
      id: 'off',
      title: 'Thu âm gốc (Tắt lọc)',
      desc: 'Giữ nguyên tín hiệu mic phòng thu / soundcard.',
    },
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
      <div className="bg-[#181B24] border border-[#2D3344] rounded-lg w-full max-w-[780px] h-[576px] max-h-[90vh] shadow-2xl flex overflow-hidden animate-fade-in">
        {/* Left Navigation Column */}
        <aside className="w-[200px] bg-[#13151C] border-r border-[#252A38] flex flex-col justify-between shrink-0">
          <div className="p-3 space-y-3">
            <div className="px-2 pt-1 pb-2 border-b border-[#232735] flex items-center gap-2 text-[#F1F5F9] font-semibold text-[13.5px]">
              <Sliders className="w-4 h-4 text-[#94A3B8]" />
              <span>{t('settings.title')}</span>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`w-full h-9 px-2.5 rounded-md flex items-center gap-2.5 text-[12.5px] font-medium transition-colors text-left ${
                      active
                        ? 'bg-[#222736] text-[#F1F5F9] border border-[#323A4F]'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-white/[0.04] border border-transparent'
                    }`}
                  >
                    <span className={active ? 'text-[#60A5FA]' : 'text-[#7D879B]'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-3 border-t border-[#232735] space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono-code text-[#8E98AC]">
              <span>RAM</span>
              <span className="text-[#CBD5E1]">{realRamUsageMb.toFixed(1)} MB</span>
            </div>
            <div className="text-[11px] text-[#7D879B]">© zcwws - Văn Cường</div>
          </div>
        </aside>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="h-12 px-5 border-b border-[#252A38] flex items-center justify-between bg-[#161922] shrink-0">
            <h2 className="text-[14px] font-semibold text-[#F1F5F9] truncate">
              {sectionTitles[section]}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-md text-[#94A3B8] hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors shrink-0"
              title="Đóng (ESC)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {section === 'devices' && (
              <>
                {/* Input & Output Selectors */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#94A3B8]">
                      Thiết bị phần cứng
                    </span>
                    <button
                      type="button"
                      onClick={onRefreshDevices}
                      className="text-[12px] font-medium text-[#60A5FA] hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> {t('settings.refreshDevices')}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[12px] font-medium text-[#CBD5E1] block">
                        {t('settings.inputDevice')}
                      </label>
                      <div className="relative">
                        <select
                          value={selectedInputId}
                          onChange={(e) => onSelectInputDevice(e.target.value)}
                          style={{ WebkitAppearance: 'none', appearance: 'none' }}
                          className="w-full h-9 appearance-none bg-[#12141A] border border-[#2C3140] focus:border-[#3B82F6] rounded-md pl-3 pr-8 text-[12.5px] text-[#F1F5F9] outline-none truncate"
                        >
                          <option value="default">{t('settings.defaultDevice')}</option>
                          {inputDevices.map((d) => (
                            <option key={d.deviceId} value={d.deviceId}>
                              {d.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-[#8E98AC] pointer-events-none absolute right-2.5 top-2.5" />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[12px] font-medium text-[#CBD5E1] block">
                        {t('settings.outputDevice')}
                      </label>
                      <div className="relative">
                        <select
                          value={selectedOutputId}
                          onChange={(e) => onSelectOutputDevice(e.target.value)}
                          style={{ WebkitAppearance: 'none', appearance: 'none' }}
                          className="w-full h-9 appearance-none bg-[#12141A] border border-[#2C3140] focus:border-[#3B82F6] rounded-md pl-3 pr-8 text-[12.5px] text-[#F1F5F9] outline-none truncate"
                        >
                          <option value="default">{t('settings.defaultDevice')}</option>
                          {outputDevices.map((d) => (
                            <option key={d.deviceId} value={d.deviceId}>
                              {d.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-[#8E98AC] pointer-events-none absolute right-2.5 top-2.5" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Voice Capture Mode */}
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#94A3B8] block">
                    {t('settings.inputMode')}
                  </span>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onVoiceInputModeChange('vad')}
                      className={`p-2.5 rounded-lg border text-left flex flex-col justify-between transition-colors ${
                        voiceInputMode === 'vad'
                          ? 'bg-[#202634] border-[#3B82F6] text-white'
                          : 'bg-[#13151C] border-[#282D3B] text-[#CBD5E1] hover:border-[#3A4154]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-[12.5px] font-semibold text-[#F1F5F9]">
                          {t('settings.vadTitle')}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            voiceInputMode === 'vad'
                              ? 'border-[#3B82F6] bg-[#3B82F6]'
                              : 'border-[#475569]'
                          }`}
                        >
                          {voiceInputMode === 'vad' && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#8E98AC] mt-1 leading-snug">
                        {t('settings.vadDesc')}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onVoiceInputModeChange('ptt')}
                      className={`p-2.5 rounded-lg border text-left flex flex-col justify-between transition-colors ${
                        voiceInputMode === 'ptt'
                          ? 'bg-[#202634] border-[#3B82F6] text-white'
                          : 'bg-[#13151C] border-[#282D3B] text-[#CBD5E1] hover:border-[#3A4154]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-[12.5px] font-semibold text-[#F1F5F9]">
                          {t('settings.pttTitle')}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            voiceInputMode === 'ptt'
                              ? 'border-[#3B82F6] bg-[#3B82F6]'
                              : 'border-[#475569]'
                          }`}
                        >
                          {voiceInputMode === 'ptt' && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#8E98AC] mt-1 leading-snug">
                        {t('settings.pttDesc')}
                      </p>
                    </button>
                  </div>

                  {/* Sensitivity or PTT Key */}
                  <div className="rounded-lg bg-[#13151C] border border-[#282D3B] p-2.5">
                    {voiceInputMode === 'ptt' ? (
                      <div className="flex items-center justify-between">
                        <span className="text-[12.5px] font-medium text-[#CBD5E1] flex items-center gap-2">
                          <Keyboard className="w-4 h-4 text-[#94A3B8]" /> {t('settings.pttKey')}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded bg-[#222736] border border-[#343C52] text-[#F1F5F9] font-mono-code text-[12px] font-medium">
                            {pttKeyConfig.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsRecordingPtt(true)}
                            className={`h-7 px-3 rounded text-[12px] font-medium ${
                              isRecordingPtt
                                ? 'bg-[#F59E0B] text-[#111318] animate-pulse'
                                : 'bg-[#252A38] hover:bg-[#31384B] text-[#F1F5F9]'
                            }`}
                          >
                            {isRecordingPtt ? t('settings.pttListening') : t('settings.pttSetKey')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-[#CBD5E1] font-medium">
                            {t('settings.vadSensitivity')}
                          </span>
                          <span className="font-mono-code font-semibold text-[#F1F5F9]">
                            {vadThreshold}%
                          </span>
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
                        <p className="text-[11px] text-[#8E98AC]">{t('settings.vadSensitivityDesc')}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Mic Check Bar */}
                <div className="rounded-lg bg-[#13151C] border border-[#282D3B] p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[#CBD5E1] flex items-center gap-2">
                      {t('settings.liveTest')}
                      <span
                        className={`text-[11.5px] ${
                          isSpeaking ? 'text-[#4ADE80]' : 'text-[#8E98AC]'
                        }`}
                      >
                        · {isSpeaking ? t('settings.soundDetected') : t('settings.soundSilent')}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleMicMonitor(!micMonitorEnabled)}
                      className={`h-7 px-2.5 rounded text-[11.5px] font-medium border transition-colors ${
                        micMonitorEnabled
                          ? 'bg-[#22C55E] border-[#22C55E] text-[#111318]'
                          : 'bg-[#222634] hover:bg-[#2C3244] border-[#333A4E] text-[#F1F5F9]'
                      }`}
                    >
                      {micMonitorEnabled ? t('settings.micMonitorStop') : t('settings.micMonitor')}
                    </button>
                  </div>
                  <div className="w-full h-2 bg-[#212532] rounded overflow-hidden">
                    <div
                      className={`h-full transition-all duration-75 ${
                        isSpeaking ? 'bg-[#22C55E]' : 'bg-[#3B82F6]'
                      }`}
                      style={{ width: `${Math.min(100, audioLevel)}%` }}
                    />
                  </div>
                </div>
              </>
            )}

            {section === 'dsp' && (
              <>
                {/* Uniform 2x2 Grid for Noise Engine */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#94A3B8] block">
                    Chế độ tách giọng &amp; lọc tạp âm
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {noiseModes.map((m) => {
                      const active = noiseMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onChangeNoiseMode(m.id)}
                          className={`p-2.5 rounded-lg border text-left flex flex-col justify-between min-h-[66px] transition-colors ${
                            active
                              ? 'bg-[#202634] border-[#3B82F6]'
                              : 'bg-[#13151C] border-[#282D3B] hover:border-[#3A4154]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-[12.5px] font-semibold text-[#F1F5F9] truncate">
                                {m.title}
                              </span>
                              {m.badge && (
                                <span className="px-1.5 py-0.5 rounded bg-[#252C3D] text-[#94A3B8] text-[10px] font-medium shrink-0">
                                  {m.badge}
                                </span>
                              )}
                            </div>
                            <span
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                active
                                  ? 'border-[#3B82F6] bg-[#3B82F6]'
                                  : 'border-[#475569]'
                              }`}
                            >
                              {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-[#8E98AC] mt-1 leading-snug">
                            {m.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Clean Table Rows for DSP Filters (Zero neon boxes!) */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#94A3B8] block">
                    {t('settings.dspFilters')}
                  </span>

                  <div className="rounded-lg bg-[#13151C] border border-[#282D3B] divide-y divide-[#232735]">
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
                      <div
                        key={idx}
                        onClick={item.onToggle}
                        className="px-3.5 py-2 flex items-center justify-between gap-4 hover:bg-white/[0.02] cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-medium text-[#F1F5F9]">
                            {item.title}
                          </div>
                          <div className="text-[11.5px] text-[#8E98AC] truncate mt-0.5">
                            {item.desc}
                          </div>
                        </div>
                        <div onClick={(e) => e.stopPropagation()}>
                          <ToggleSwitch checked={item.active} onChange={item.onToggle} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {section === 'network' && (
              <form onSubmit={handleSaveTurn} className="space-y-4">
                <div className="rounded-lg bg-[#13151C] border border-[#282D3B] p-3.5 space-y-1">
                  <div className="text-[13px] font-semibold text-[#F1F5F9]">
                    Kết nối P2P trực tiếp (STUN) &amp; TURN Relay
                  </div>
                  <p className="text-[12px] text-[#8E98AC] leading-relaxed">
                    {t('settings.networkDesc')}
                  </p>
                </div>

                <div className="rounded-lg bg-[#13151C] border border-[#282D3B] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[13px] font-medium text-[#F1F5F9]">
                        {t('settings.turnToggle')}
                      </div>
                      <div className="text-[11.5px] text-[#8E98AC] mt-0.5">
                        {t('settings.turnToggleDesc')}
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={turnEnabled}
                      onChange={() => setTurnEnabled((v) => !v)}
                    />
                  </div>

                  {turnEnabled && (
                    <div className="space-y-3 pt-3 border-t border-[#232735]">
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
                      <div className="grid grid-cols-2 gap-3">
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

                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#232735]">
                    {networkSaved && (
                      <span className="text-[12px] text-[#4ADE80] flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Đã lưu cấu hình
                      </span>
                    )}
                    <button
                      type="submit"
                      className="h-8 px-3.5 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-white font-medium text-[12px] transition-colors"
                    >
                      {t('settings.saveNetwork')}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {section === 'system' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#94A3B8] flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5" /> {t('settings.languageTitle')}
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    {languages.map((item) => {
                      const active = language === item.code;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => setLanguage(item.code)}
                          className={`h-10 px-3.5 rounded-lg border flex items-center justify-between text-[12.5px] font-medium transition-colors ${
                            active
                              ? 'bg-[#202634] border-[#3B82F6] text-white'
                              : 'bg-[#13151C] border-[#282D3B] text-[#CBD5E1] hover:border-[#3A4154]'
                          }`}
                        >
                          <span>{item.nativeName}</span>
                          {active && <Check className="w-4 h-4 text-[#60A5FA]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg bg-[#13151C] border border-[#282D3B] divide-y divide-[#232735]">
                  <div className="px-3.5 py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[13px] font-medium text-[#F1F5F9]">
                        {t('settings.ramMonitor')}
                      </div>
                      <div className="text-[11.5px] text-[#8E98AC] mt-0.5">
                        {t('settings.ramDesc')}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-code text-[15px] font-semibold text-[#4ADE80]">
                        {realRamUsageMb.toFixed(1)} MB
                      </div>
                      <div className="text-[11px] text-[#8E98AC]">{APP_CONFIG.name}</div>
                    </div>
                  </div>

                  <div className="px-3.5 py-3 flex items-center justify-between gap-4">
                    <span className="text-[12.5px] text-[#CBD5E1]">
                      {t('settings.showRamBadge')}
                    </span>
                    <ToggleSwitch
                      checked={showRamBadge}
                      onChange={() => onToggleRamBadge(!showRamBadge)}
                    />
                  </div>

                  <div className="px-3.5 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#F1F5F9]">
                      <UserIcon className="w-4 h-4 text-[#94A3B8]" />
                      <span>{t('profile.title')}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProfileModal();
                      }}
                      className="h-7 px-3 rounded bg-[#232735] hover:bg-[#2F3548] border border-[#343B4E] text-[#F1F5F9] text-[12px] font-medium transition-colors"
                    >
                      {t('settings.editProfile')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="h-12 px-5 border-t border-[#252A38] bg-[#14161D] flex items-center justify-between shrink-0">
            <span className="text-[11.5px] text-[#7D879B]">
              Các thiết lập âm thanh được áp dụng trực tiếp
            </span>
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-4 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-white font-semibold text-[12.5px] transition-colors"
            >
              {t('settings.done')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
