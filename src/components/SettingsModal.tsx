import type { ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../audio/AudioManager.ts';
import type { AudioConfig } from '../shared/types.ts';

export interface SettingsModalProps {
  open: boolean;
  audioConfig: AudioConfig;
  testingMode?: boolean;
  onToggleTestingMode?: () => void;
  onAudioChange: (nextConfig: AudioConfig) => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  audioConfig,
  testingMode = false,
  onToggleTestingMode,
  onAudioChange,
  onClose,
}: SettingsModalProps) {
  const handleToggleMute = () => {
    audioManager.unlock();
    const updated = audioManager.setMuted(!audioConfig.muted);
    onAudioChange(updated);
    if (!updated.muted) {
      audioManager.playSfx('sfx_ui_click');
    }
  };

  const handleVolumeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = Number.parseFloat(event.target.value);
    const nextVolume = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0.7;
    audioManager.unlock();
    const updated = audioManager.setVolume(nextVolume);
    onAudioChange(updated);
  };

  const handleAmbienceChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = Number.parseFloat(event.target.value);
    const nextAmb = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0.45;
    audioManager.unlock();
    const updated = audioManager.setAmbienceVolume(nextAmb);
    onAudioChange(updated);
  };

  const handleClose = () => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    onClose();
  };

  const volumePercent = Math.round(audioConfig.volume * 100);
  const ambiencePercent = Math.round((audioConfig.ambienceVolume ?? 0.45) * 100);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="settings-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#26334D]/70 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
          data-testid="settings-modal"
        >
          <motion.div
            key="settings-card"
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="my-auto w-full max-w-sm rounded-2xl border-2 border-[#D9A86C] bg-[#E8CFA7] p-6 text-[#4A4039] shadow-[0_20px_50px_rgba(38,51,77,0.5)]"
          >
            <div className="flex items-center justify-between border-b border-[#D9A86C]/60 pb-3">
              <h2 id="settings-modal-title" className="text-lg font-bold text-[#4A4039]">
                Settings
              </h2>
              <span className="rounded-full bg-[#F5D8DB] px-2.5 py-0.5 text-xs font-semibold text-[#4A4039]">
                Audio
              </span>
            </div>

            <div className="mt-5 space-y-5">
              {/* Mute Toggle */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-[#D9A86C]/60 bg-[#F5D8DB]/35 px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-[#4A4039]">Sound &amp; Music</p>
                  <p className="text-xs text-[#4A4039]/75">
                    {audioConfig.muted ? 'Currently muted' : 'Playing cozy audio'}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="audio-mute-toggle"
                  aria-pressed={audioConfig.muted}
                  onClick={handleToggleMute}
                  className={`min-h-[40px] min-w-[92px] rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-[0.98] ${
                    audioConfig.muted
                      ? 'border-[#4A4039]/30 bg-[#4A4039] text-[#E8CFA7]'
                      : 'border-[#D9A86C] bg-[#E8AFC0] text-[#4A4039]'
                  }`}
                >
                  {audioConfig.muted ? 'Muted' : 'Unmuted'}
                </button>
              </div>

              {/* Volume Slider */}
              <div className="rounded-xl border border-[#D9A86C]/60 bg-[#F5D8DB]/35 px-4 py-3">
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="audio-volume-slider"
                    className="text-sm font-bold text-[#4A4039]"
                  >
                    Master Volume
                  </label>
                  <span className="text-xs font-bold text-[#4A4039]/80">
                    {volumePercent}%
                  </span>
                </div>
                <input
                  id="audio-volume-slider"
                  data-testid="audio-volume-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audioConfig.volume}
                  onChange={handleVolumeChange}
                  className="h-2.5 w-full cursor-pointer accent-[#D9A86C]"
                />
              </div>

              {/* Nature & Birds Ambience Slider */}
              <div className="rounded-xl border border-[#A9C7B5]/70 bg-[#C6D8A7]/25 px-4 py-3">
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="audio-ambience-slider"
                    className="text-sm font-bold text-[#4A4039]"
                  >
                    Nature &amp; Birds
                  </label>
                  <span className="text-xs font-bold text-[#4A4039]/80">
                    {ambiencePercent}%
                  </span>
                </div>
                <input
                  id="audio-ambience-slider"
                  data-testid="audio-ambience-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audioConfig.ambienceVolume ?? 0.45}
                  onChange={handleAmbienceChange}
                  className="h-2.5 w-full cursor-pointer accent-[#A9C7B5]"
                />
              </div>

              {onToggleTestingMode && (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-[#B8A9D6]/60 bg-[#F5D8DB]/25 px-4 py-2.5">
                  <div>
                    <p className="text-xs font-bold text-[#4A4039]">Testing Mode</p>
                    <p className="text-[11px] text-[#4A4039]/70">
                      Area jump, 26/26 &amp; companion (F9)
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="btn-toggle-testing-mode"
                    onClick={() => {
                      audioManager.unlock();
                      audioManager.playSfx('sfx_ui_click');
                      onToggleTestingMode();
                    }}
                    className={`min-h-[34px] min-w-[68px] rounded-xl border px-3 py-1 text-xs font-bold transition ${
                      testingMode
                        ? 'border-[#4A4039]/25 bg-[#B8A9D6] text-[#4A4039]'
                        : 'border-[#D9A86C]/70 bg-[#E8CFA7] text-[#4A4039]'
                    }`}
                  >
                    {testingMode ? 'ON' : 'OFF'}
                  </button>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                data-testid="btn-close-settings"
                onClick={handleClose}
                className="min-h-[44px] w-full rounded-xl border-2 border-[#4A4039]/25 bg-[#D9A86C] px-5 py-2 text-sm font-bold text-[#4A4039] transition hover:bg-[#E8AFC0] active:scale-[0.98]"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
