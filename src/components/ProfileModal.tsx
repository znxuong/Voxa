import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Friend } from '../types';
import { Upload, Check, User as UserIcon, X, Smile, AudioWaveform } from 'lucide-react';
import { useLanguage } from '../i18n';
import { APP_CONFIG } from '../config/appConfig';
import { generateInitialAvatar, getPresetAvatars, resizeImageFile } from '../utils/avatar';

interface ProfileModalProps {
  isOpen: boolean;
  initialProfile?: Friend | null;
  onSave: (profile: Friend) => void;
  onClose?: () => void;
  isEditing?: boolean;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  initialProfile,
  onSave,
  onClose,
  isEditing = false,
}) => {
  const { t } = useLanguage();
  const [name, setName] = useState(initialProfile?.name || '');
  const [customStatus, setCustomStatus] = useState(initialProfile?.customStatus || '');
  const [customUploadedAvatar, setCustomUploadedAvatar] = useState<string | null>(null);
  const [selectedPresetIdx, setSelectedPresetIdx] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const presets = useMemo(() => getPresetAvatars(name || 'V'), [name]);

  useEffect(() => {
    if (isOpen) {
      setName(initialProfile?.name || '');
      setCustomStatus(initialProfile?.customStatus || '');
      if (initialProfile?.avatar?.startsWith('data:image/jpeg')) {
        setCustomUploadedAvatar(initialProfile.avatar);
      } else {
        setCustomUploadedAvatar(null);
      }
    }
  }, [initialProfile, isOpen]);

  if (!isOpen) return null;

  const activeAvatar = customUploadedAvatar || presets[selectedPresetIdx] || generateInitialAvatar(name);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizeImageFile(file, 200, 0.85);
      setCustomUploadedAvatar(resized);
    } catch {}
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newProfile: Friend = {
      ...(initialProfile || {}),
      id: initialProfile?.id || `user-${Date.now()}`,
      name: name.trim(),
      avatar: activeAvatar,
      status: 'online',
      customStatus: customStatus.trim() || undefined,
    };
    onSave(newProfile);
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 select-none">
      <div className="studio-card rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-5 relative animate-fade-in">
        {isEditing && onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl text-studio-muted hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="text-center space-y-1.5">
          <div className="w-11 h-11 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <AudioWaveform className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-white">{t('profile.title')}</h2>
          <p className="text-xs text-studio-muted">
            {isEditing ? t('profile.subtitle') : APP_CONFIG.fullTitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col items-center">
            <div className="relative group">
              <img
                src={activeAvatar}
                alt="Avatar"
                className="w-20 h-20 rounded-full object-cover ring-4 ring-emerald-500/70"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-[10px] text-white transition-opacity"
              >
                <Upload className="w-4 h-4 mb-0.5 text-emerald-400" />
                {t('profile.upload')}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-studio-muted">{t('profile.name')}</label>
            <div className="bg-studio-bg border border-studio-border focus-within:border-emerald-400 rounded-xl px-3 py-2 flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-emerald-400" />
              <input
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('profile.namePlaceholder')}
                className="bg-transparent flex-1 text-xs text-white placeholder-gray-500 outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-studio-muted">{t('profile.status')}</label>
            <div className="bg-studio-bg border border-studio-border focus-within:border-emerald-400 rounded-xl px-3 py-2 flex items-center gap-2">
              <Smile className="w-4 h-4 text-sky-400" />
              <input
                type="text"
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value)}
                placeholder={t('profile.statusPlaceholder')}
                className="bg-transparent flex-1 text-xs text-white placeholder-gray-500 outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-studio-muted">
              <span>{t('profile.avatar')}</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-emerald-400 hover:underline flex items-center gap-1"
              >
                <Upload className="w-3 h-3" /> {t('profile.upload')}
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="grid grid-cols-6 gap-2">
              {presets.map((av, idx) => {
                const selected = !customUploadedAvatar && selectedPresetIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCustomUploadedAvatar(null);
                      setSelectedPresetIdx(idx);
                    }}
                    className={`relative rounded-full p-0.5 transition-all ${
                      selected ? 'ring-2 ring-emerald-400 scale-105' : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={av} alt={`Preset ${idx}`} className="w-10 h-10 rounded-full object-cover" />
                    {selected && (
                      <span className="absolute -bottom-0.5 -right-0.5 bg-emerald-400 text-slate-950 p-0.5 rounded-full">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            {isEditing && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-medium text-xs border border-studio-border transition-colors"
              >
                {t('profile.cancel')}
              </button>
            )}
            <button
              type="submit"
              disabled={!name.trim()}
              className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors disabled:opacity-40"
            >
              {isEditing ? t('profile.save') : t('profile.enterApp')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
