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
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-[#1B1C24] border border-white/[0.09] rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-5 relative animate-fade-in">
        {isEditing && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl text-[#8E92A4] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#5B61F6] flex items-center justify-center text-white">
            <AudioWaveform className="w-6 h-6" />
          </div>
          <h2 className="text-[18px] font-bold text-white">{t('profile.title')}</h2>
          <p className="text-[13px] text-[#8E92A4]">
            {isEditing ? t('profile.subtitle') : APP_CONFIG.fullTitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col items-center">
            <div className="relative group">
              <img
                src={activeAvatar}
                alt="Avatar"
                className="w-20 h-20 rounded-full object-cover ring-4 ring-[#5B61F6]/60"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 rounded-full bg-black/65 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-[12px] font-medium text-white transition-opacity"
              >
                <Upload className="w-4 h-4 mb-0.5 text-[#5EEAD4]" />
                {t('profile.upload')}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-[#D1D5DB]">{t('profile.name')}</label>
            <div className="bg-[#13141A] border border-white/[0.08] focus-within:border-[#5B61F6] rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
              <UserIcon className="w-4 h-4 text-[#5B61F6]" />
              <input
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('profile.namePlaceholder')}
                className="bg-transparent flex-1 text-[14px] text-white placeholder-[#7B7F94] outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-[#D1D5DB]">{t('profile.status')}</label>
            <div className="bg-[#13141A] border border-white/[0.08] focus-within:border-[#5B61F6] rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
              <Smile className="w-4 h-4 text-[#5EEAD4]" />
              <input
                type="text"
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value)}
                placeholder={t('profile.statusPlaceholder')}
                className="bg-transparent flex-1 text-[14px] text-white placeholder-[#7B7F94] outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[13px] text-[#8E92A4]">
              <span>{t('profile.avatar')}</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[#5B61F6] hover:underline font-medium flex items-center gap-1"
              >
                <Upload className="w-3.5 h-3.5" /> {t('profile.upload')}
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="grid grid-cols-6 gap-2.5">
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
                      selected ? 'ring-2 ring-[#5B61F6] scale-105' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={av} alt={`Preset ${idx}`} className="w-11 h-11 rounded-full object-cover" />
                    {selected && (
                      <span className="absolute -bottom-0.5 -right-0.5 bg-[#5B61F6] text-white p-0.5 rounded-full">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            {isEditing && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl bg-[#242530] hover:bg-[#2E303E] text-[#D1D5DB] font-semibold text-[13.5px] transition-colors"
              >
                {t('profile.cancel')}
              </button>
            )}
            <button
              type="submit"
              disabled={!name.trim()}
              className="flex-1 py-2.5 rounded-xl bg-[#5B61F6] hover:bg-[#4F55E6] text-white font-semibold text-[13.5px] transition-colors disabled:opacity-40"
            >
              {isEditing ? t('profile.save') : t('profile.enterApp')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
