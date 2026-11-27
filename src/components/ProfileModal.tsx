import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Friend } from '../types';
import { Upload, Check, User as UserIcon, X, Smile } from 'lucide-react';
import { useLanguage } from '../i18n';
import { APP_CONFIG } from '../config/appConfig';
import { generateInitialAvatar, getPresetAvatars, resizeImageFile } from '../utils/avatar';
import { BrandLogo } from './BrandLogo';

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

  const activeAvatar =
    customUploadedAvatar || presets[selectedPresetIdx] || generateInitialAvatar(name);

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
    <div className="fixed inset-0 bg-black/80 backdrop-blur-[2px] flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-[#141519] border border-white/[0.12] rounded-[8px] w-full max-w-[400px] shadow-2xl p-5 space-y-4 relative animate-fade-in">
        {isEditing && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-[5px] text-[#8F95A3] hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-3 pb-3 border-b border-white/[0.07]">
          <BrandLogo size={26} />
          <div>
            <h2 className="text-[14.5px] font-semibold text-[#ECEEF2]">{t('profile.title')}</h2>
            <p className="text-[11.5px] text-[#8F95A3]">
              {isEditing ? t('profile.subtitle') : APP_CONFIG.fullTitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="flex items-center gap-4 p-3 rounded-[6px] bg-[#0C0D0F] border border-white/[0.06]">
            <div className="relative group shrink-0">
              <img
                src={activeAvatar}
                alt="Avatar"
                className="w-14 h-14 rounded-full object-cover ring-2 ring-white/[0.12]"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 rounded-full bg-black/70 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                title={t('profile.upload')}
              >
                <Upload className="w-4 h-4" />
              </button>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium text-[#ECEEF2] truncate">
                {name.trim() || 'Tên hiển thị của bạn'}
              </div>
              <div className="text-[11.5px] text-[#5A606D] truncate mt-0.5">
                {customStatus.trim() || 'Trạng thái mặc định'}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1.5 text-[11.5px] text-[#60A5FA] hover:underline font-medium inline-flex items-center gap-1"
              >
                <Upload className="w-3 h-3" /> {t('profile.upload')}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#8F95A3]">{t('profile.name')}</label>
            <div className="bg-[#0C0D0F] border border-white/[0.08] focus-within:border-[#2E6BE6] rounded-[6px] px-3 py-2 flex items-center gap-2">
              <UserIcon className="w-3.5 h-3.5 text-[#5A606D]" />
              <input
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('profile.namePlaceholder')}
                className="bg-transparent flex-1 text-[13px] text-[#ECEEF2] placeholder-[#5A606D] outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[#8F95A3]">{t('profile.status')}</label>
            <div className="bg-[#0C0D0F] border border-white/[0.08] focus-within:border-[#2E6BE6] rounded-[6px] px-3 py-2 flex items-center gap-2">
              <Smile className="w-3.5 h-3.5 text-[#5A606D]" />
              <input
                type="text"
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value)}
                placeholder={t('profile.statusPlaceholder')}
                className="bg-transparent flex-1 text-[13px] text-[#ECEEF2] placeholder-[#5A606D] outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[12px] font-medium text-[#8F95A3]">{t('profile.avatar')}</div>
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
                    className={`relative rounded-full p-0.5 transition-all flex items-center justify-center ${
                      selected ? 'ring-2 ring-[#2E6BE6]' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={av}
                      alt={`Preset ${idx}`}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    {selected && (
                      <span className="absolute -bottom-0.5 -right-0.5 bg-[#2E6BE6] text-white p-0.5 rounded-full">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2 pt-2 border-t border-white/[0.07]">
            {isEditing && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-8 rounded-[6px] bg-[#181A1F] hover:bg-[#20232A] border border-white/[0.08] text-[#ECEEF2] font-medium text-[12.5px] transition-colors"
              >
                {t('profile.cancel')}
              </button>
            )}
            <button
              type="submit"
              disabled={!name.trim()}
              className="flex-1 h-8 rounded-[6px] bg-[#2E6BE6] hover:bg-[#2459C7] text-white font-medium text-[12.5px] transition-colors disabled:opacity-40"
            >
              {isEditing ? t('profile.save') : t('profile.enterApp')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
