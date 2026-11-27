import React, { useState, useRef, useEffect } from 'react';
import {
  MoreHorizontal,
  Paperclip,
  Send,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
} from 'lucide-react';
import { Friend, Message } from '../types';
import { useLanguage } from '../i18n';
import { resizeImageFile } from '../utils/avatar';

interface ChatPanelProps {
  inRoom: boolean;
  currentUser: Friend;
  participants: Friend[];
  messages: Message[];
  onSendMessage: (text: string, imageUrl?: string) => void;
  onSetPeerVolume: (peerId: string, volume: number) => void;
  onToggleLocalMutePeer: (peerId: string) => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  inRoom,
  currentUser,
  participants,
  messages,
  onSendMessage,
  onSetPeerVolume,
  onToggleLocalMutePeer,
}) => {
  const { t } = useLanguage();
  const [inputText, setInputText] = useState('');
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleImageFile = async (file: File) => {
    try {
      const dataUrl = await resizeImageFile(file, 1024, 0.82);
      setPendingImage(dataUrl);
    } catch {}
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          handleImageFile(file);
          e.preventDefault();
          break;
        }
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inRoom || (!inputText.trim() && !pendingImage)) return;
    onSendMessage(inputText.trim(), pendingImage || undefined);
    setInputText('');
    setPendingImage(null);
  };

  return (
    <>
      <aside className="w-80 h-full bg-[#1A1E26] border-l border-[#2D3340] flex flex-col shrink-0 select-none">
        {/* Top Half: Room Chat */}
        <section className="flex-1 flex flex-col min-h-0">
          <div className="px-4 py-3.5 border-b border-[#2D3340] flex items-center justify-between shrink-0">
            <div>
              <h2 className="text-sm font-semibold text-white">Room Chat</h2>
              <p className="text-[11px] text-[#7C8494]">Messages &amp; images</p>
            </div>
            <MoreHorizontal className="w-4 h-4 text-[#8B93A4]" />
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {!inRoom ? (
              <div className="h-full flex items-center justify-center text-center px-4">
                <p className="text-xs text-[#7C8494]">{t('chat.notInRoom')}</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-center px-4">
                <p className="text-xs text-[#7C8494] leading-relaxed">{t('chat.empty')}</p>
              </div>
            ) : (
              messages.map((msg) =>
                msg.isSystem ? (
                  <div key={msg.id} className="flex justify-center py-0.5">
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#222731] border border-[#2D3340] text-[#8B93A4]">
                      {msg.content} · {msg.timestamp}
                    </span>
                  </div>
                ) : (
                  <div key={msg.id} className="flex items-start gap-2.5">
                    <img
                      src={msg.senderAvatar}
                      alt={msg.senderName}
                      className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {msg.senderName}
                        </span>
                        <span className="text-[10px] text-[#7C8494] shrink-0">
                          {msg.timestamp}
                        </span>
                      </div>

                      <div className="bg-[#222731] border border-[#2D3340] rounded-lg px-3 py-2 space-y-2 select-text">
                        {msg.content && (
                          <p className="text-xs text-[#D1D5DB] leading-relaxed break-words whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        )}
                        {msg.imageUrl && (
                          <div className="relative group overflow-hidden rounded-lg border border-[#2D3340] bg-[#12151B]">
                            <img
                              src={msg.imageUrl}
                              alt="Attachment"
                              onClick={() => setLightboxImage(msg.imageUrl!)}
                              className="w-full max-h-48 object-cover cursor-pointer"
                            />
                            <button
                              type="button"
                              onClick={() => setLightboxImage(msg.imageUrl!)}
                              className="absolute bottom-2 right-2 p-1 rounded bg-[#12151B]/85 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              )
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-[#2D3340] space-y-2 shrink-0">
            {pendingImage && (
              <div className="relative inline-block rounded-lg overflow-hidden border border-[#5B8DEF] bg-[#222731] p-1">
                <img src={pendingImage} alt="Preview" className="h-14 w-auto rounded object-cover" />
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  className="absolute top-1 right-1 p-0.5 rounded-full bg-[#12151B] text-white hover:bg-[#EF4444]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 bg-[#222731] border border-[#2D3340] focus-within:border-[#5B8DEF] rounded-lg px-2.5 py-1.5 transition-colors">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={!inRoom}
                onClick={() => fileInputRef.current?.click()}
                className="p-1 text-[#8B93A4] hover:text-white disabled:opacity-40 transition-colors"
                title={t('chat.uploadImage')}
              >
                <Paperclip className="w-3.5 h-3.5" />
              </button>
              <input
                type="text"
                disabled={!inRoom}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onPaste={handlePaste}
                placeholder={t('chat.placeholder')}
                className="bg-transparent flex-1 text-xs text-white placeholder-[#7C8494] outline-none min-w-0 disabled:opacity-40"
              />
              <button
                type="submit"
                disabled={!inRoom || (!inputText.trim() && !pendingImage)}
                className="p-1.5 rounded-md bg-[#5B8DEF] hover:bg-[#4B7DE0] text-white disabled:opacity-35 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </section>

        {/* Bottom Half: Participants Volume Mixer */}
        <section className="border-t border-[#2D3340] p-4 space-y-3 shrink-0 max-h-60 overflow-y-auto">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wide text-white uppercase">
              Participants
            </h3>
            <Volume2 className="w-4 h-4 text-[#8B93A4]" />
          </div>

          {!inRoom || participants.length === 0 ? (
            <div className="flex items-center justify-between text-xs text-[#7C8494] py-1">
              <div className="flex items-center gap-2">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-6 h-6 rounded-full object-cover"
                />
                <span className="text-[#D1D5DB] truncate max-w-[130px]">
                  {currentUser.name || 'You'}
                </span>
              </div>
              <span className="text-[11px]">{inRoom ? 'Đang chờ bạn bè' : 'Chưa vào phòng'}</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {participants.map((person) => (
                <div key={person.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleLocalMutePeer(person.id)}
                    className="relative shrink-0"
                    title={person.isLocallyMuted ? t('left.unmuteForMe') : t('left.muteForMe')}
                  >
                    <img
                      src={person.avatar}
                      alt={person.name}
                      className={`w-6 h-6 rounded-full object-cover ${
                        person.isLocallyMuted ? 'opacity-40' : ''
                      }`}
                    />
                    {person.isLocallyMuted && (
                      <VolumeX className="w-3 h-3 text-[#EF4444] absolute -bottom-0.5 -right-0.5 bg-[#1A1E26] rounded-full" />
                    )}
                  </button>
                  <span className="text-xs text-[#D1D5DB] truncate w-20 shrink-0">
                    {person.name}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    step={5}
                    value={person.isLocallyMuted ? 0 : person.volume ?? 100}
                    onChange={(e) => onSetPeerVolume(person.id, Number(e.target.value))}
                    className="flex-1 h-1.5 bg-[#222731] rounded-lg cursor-pointer accent-[#5B8DEF]"
                    aria-label={`${person.name} volume`}
                  />
                  <span className="text-[10px] text-[#8B93A4] w-9 text-right font-mono shrink-0">
                    {person.isLocallyMuted ? '0%' : `${person.volume ?? 100}%`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </aside>

      {lightboxImage && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-6"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 p-2 rounded-lg bg-[#222731] text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxImage}
              alt="Full view"
              className="max-h-[85vh] max-w-full rounded-xl object-contain border border-[#2D3340]"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </>
  );
};
