import { audioManager } from '../audio/AudioManager.ts';
import { AREAS, AREA_ORDER, TOTAL_LETTERS } from '../shared/areas.ts';
import type { AreaId } from '../shared/types.ts';

export interface TestingPanelProps {
  visible: boolean;
  currentArea: AreaId;
  collectedCount: number;
  endingCompleted: boolean;
  onTeleport: (area: AreaId) => void;
  onCollectAll: () => void;
  onUnlockNextGate: () => void;
  onToggleCompanion: () => void;
  onTriggerEnding: () => void;
  onReset: () => void;
  onClose: () => void;
}

export function TestingPanel({
  visible,
  currentArea,
  collectedCount,
  endingCompleted,
  onTeleport,
  onCollectAll,
  onUnlockNextGate,
  onToggleCompanion,
  onTriggerEnding,
  onReset,
  onClose,
}: TestingPanelProps) {
  if (!visible) return null;

  const click = (fn: () => void) => {
    audioManager.unlock();
    audioManager.playSfx('sfx_ui_click');
    fn();
  };

  return (
    <div
      data-testid="testing-panel"
      style={{
        bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        left: 'max(0.75rem, env(safe-area-inset-left))',
      }}
      className="fixed z-50 max-h-[70dvh] w-64 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl border-2 border-[#B8A9D6] bg-[#26334D]/94 p-3 text-[#F5D8DB] shadow-[0_16px_40px_rgba(0,0,0,0.45)] backdrop-blur-sm"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-extrabold tracking-wider text-[#E8AFC0] uppercase">
          Testing Mode (F9)
        </span>
        <button
          type="button"
          data-testid="btn-close-testing"
          onClick={() => click(onClose)}
          className="rounded-lg bg-[#F5D8DB]/15 px-2 py-0.5 text-[11px] font-bold hover:bg-[#F5D8DB]/30"
        >
          Hide
        </button>
      </div>

      {/* Quick Area Teleport */}
      <div className="mb-2">
        <p className="mb-1 text-[10px] font-semibold text-[#E8CFA7]/80 uppercase">
          Jump to Area
        </p>
        <div className="grid grid-cols-2 gap-1">
          {AREA_ORDER.map((areaId) => {
            const active = areaId === currentArea;
            return (
              <button
                key={areaId}
                type="button"
                data-testid={`test-tp-${areaId}`}
                onClick={() => click(() => onTeleport(areaId))}
                className={`rounded-lg border px-2 py-1 text-[11px] font-bold capitalize transition ${
                  active
                    ? 'border-[#F5D8DB] bg-[#E8AFC0] text-[#4A4039]'
                    : 'border-[#D9A86C]/45 bg-[#4A4039]/60 text-[#E8CFA7] hover:bg-[#4A4039]'
                }`}
              >
                {areaId === 'garden' ? 'Garden' : AREAS[areaId].name.replace('The ', '')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Letter & Companion Controls */}
      <div className="mb-2">
        <p className="mb-1 text-[10px] font-semibold text-[#E8CFA7]/80 uppercase">
          Progress ({collectedCount}/{TOTAL_LETTERS})
        </p>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            data-testid="test-unlock-next"
            onClick={() => click(onUnlockNextGate)}
            className="rounded-lg border border-[#A9C7B5]/60 bg-[#263B35]/80 px-2 py-1 text-[11px] font-bold text-[#C6D8A7] hover:bg-[#263B35]"
          >
            Next Gate
          </button>
          <button
            type="button"
            data-testid="test-collect-all"
            onClick={() => click(onCollectAll)}
            className="rounded-lg border border-[#D9A86C]/70 bg-[#D9A86C]/25 px-2 py-1 text-[11px] font-bold text-[#E8CFA7] hover:bg-[#D9A86C]/45"
          >
            26/26 Letters
          </button>
          <button
            type="button"
            data-testid="test-toggle-companion"
            onClick={() => click(onToggleCompanion)}
            className="col-span-2 rounded-lg border border-[#E8AFC0]/60 bg-[#E8AFC0]/20 px-2 py-1 text-[11px] font-bold text-[#F5D8DB] hover:bg-[#E8AFC0]/35"
          >
            Companion: {endingCompleted ? 'ON (Following)' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Ending & Reset */}
      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          data-testid="test-trigger-ending"
          onClick={() => click(onTriggerEnding)}
          className="rounded-lg border border-[#F5D8DB]/70 bg-[#E8AFC0] px-2 py-1.5 text-[11px] font-extrabold text-[#4A4039] hover:bg-[#F5D8DB]"
        >
          Ending
        </button>
        <button
          type="button"
          data-testid="test-reset"
          onClick={() => click(onReset)}
          className="rounded-lg border border-[#D9A86C]/60 bg-[#4A4039]/80 px-2 py-1.5 text-[11px] font-bold text-[#E8CFA7] hover:bg-[#4A4039]"
        >
          Reset 0/26
        </button>
      </div>
    </div>
  );
}
