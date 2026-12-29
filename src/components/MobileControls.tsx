import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { audioManager } from '../audio/AudioManager.ts';
import { gameEventBus } from '../shared/events.ts';

export interface MobileControlsProps {
  visible: boolean;
  disabled: boolean;
  canInteract: boolean;
}

const JOYSTICK_MAX_RADIUS = 38;

export function MobileControls({
  visible,
  disabled,
  canInteract,
}: MobileControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastInteractPointerTimeRef = useRef<number>(0);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const resetJoystick = useCallback(() => {
    activePointerIdRef.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    gameEventBus.emit('input:virtual-joystick', { x: 0, y: 0, active: false });
  }, []);

  useEffect(() => {
    if (!visible || disabled) {
      resetJoystick();
    }
  }, [disabled, resetJoystick, visible]);

  const updateJoystickFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const baseEl = baseRef.current;
      if (!baseEl || disabled) return;

      const rect = baseEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const dx = clientX - centerX;
      const dy = clientY - centerY;
      const distance = Math.hypot(dx, dy);

      const clampedDist = Math.min(JOYSTICK_MAX_RADIUS, distance);
      const angle = distance > 0 ? Math.atan2(dy, dx) : 0;

      const offsetX = distance > 0 ? Math.cos(angle) * clampedDist : 0;
      const offsetY = distance > 0 ? Math.sin(angle) * clampedDist : 0;

      setKnobOffset({ x: offsetX, y: offsetY });

      const normX = Math.max(-1, Math.min(1, offsetX / JOYSTICK_MAX_RADIUS));
      const normY = Math.max(-1, Math.min(1, offsetY / JOYSTICK_MAX_RADIUS));
      const active = clampedDist > 3;

      gameEventBus.emit('input:virtual-joystick', {
        x: active ? normX : 0,
        y: active ? normY : 0,
        active,
      });
    },
    [disabled]
  );

  const handleJoystickPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    audioManager.unlock();

    if (activePointerIdRef.current !== null) return;
    activePointerIdRef.current = event.pointerId;
    setIsDragging(true);

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture failure on synthetic test pointers.
    }

    updateJoystickFromClientPoint(event.clientX, event.clientY);
  };

  const handleJoystickPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || activePointerIdRef.current !== event.pointerId) return;
    event.preventDefault();
    updateJoystickFromClientPoint(event.clientX, event.clientY);
  };

  const handleJoystickPointerUpOrCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    event.preventDefault();
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors.
    }
    resetJoystick();
  };

  const handleInteractPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    event.preventDefault();
    lastInteractPointerTimeRef.current = performance.now();
    audioManager.unlock();
    gameEventBus.emit('input:interact');
  };

  const handleInteractClick = () => {
    if (disabled) return;
    // Allow synthetic click() in tests while avoiding duplicate fire right after pointerdown.
    if (performance.now() - lastInteractPointerTimeRef.current < 300) {
      return;
    }
    audioManager.unlock();
    gameEventBus.emit('input:interact');
  };

  if (!visible) {
    return null;
  }

  return (
    <div
      data-testid="mobile-controls"
      aria-hidden={disabled}
      style={{
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
      }}
      className={`fixed inset-x-0 bottom-0 z-20 flex items-end justify-between transition-opacity duration-150 ${
        disabled ? 'pointer-events-none opacity-0' : 'pointer-events-none opacity-100'
      }`}
    >
      {/* Virtual Joystick (Bottom-Left) */}
      <div
        ref={baseRef}
        data-testid="mobile-joystick"
        onPointerDown={handleJoystickPointerDown}
        onPointerMove={handleJoystickPointerMove}
        onPointerUp={handleJoystickPointerUpOrCancel}
        onPointerCancel={handleJoystickPointerUpOrCancel}
        className={`gameplay-lock relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#D9A86C]/80 bg-[#4A4039]/58 shadow-lg backdrop-blur-[2px] sm:h-28 sm:w-28 ${
          disabled ? 'pointer-events-none' : 'pointer-events-auto touch-none'
        }`}
        aria-label="Movement joystick"
      >
        <div
          aria-hidden="true"
          className="h-14 w-14 rounded-full border border-dashed border-[#E8CFA7]/35 sm:h-16 sm:w-16"
        />
        <div
          aria-hidden="true"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className={`absolute h-10 w-10 rounded-full border-2 border-[#F5D8DB] shadow-md transition-colors sm:h-12 sm:w-12 ${
            isDragging ? 'bg-[#E8AFC0]' : 'bg-[#D9A86C]/90'
          }`}
        />
      </div>

      {/* Touch Interact Button (Bottom-Right) */}
      <button
        type="button"
        data-testid="mobile-interact-btn"
        disabled={disabled}
        onPointerDown={handleInteractPointerDown}
        onClick={handleInteractClick}
        className={`gameplay-lock flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 shadow-lg backdrop-blur-[2px] transition active:scale-95 ${
          disabled ? 'pointer-events-none' : 'pointer-events-auto touch-none'
        } ${
          canInteract
            ? 'border-[#F5D8DB] bg-[#E8AFC0] text-[#4A4039] ring-4 ring-[#F5D8DB]/40'
            : 'border-[#D9A86C]/85 bg-[#4A4039]/78 text-[#E8CFA7]'
        }`}
        aria-label="Interact"
      >
        <span className="text-base leading-none font-extrabold">✦</span>
        <span className="mt-0.5 text-[10px] font-bold tracking-wide uppercase">Use</span>
      </button>
    </div>
  );
}
