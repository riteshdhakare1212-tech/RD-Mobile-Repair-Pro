import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Grid3X3, KeyRound, Lock, Play, RotateCcw, Unlock } from 'lucide-react';
import { DeviceLockType } from '../types';

const LOCK_OPTIONS: {
  id: DeviceLockType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'none', label: 'None', icon: Unlock },
  { id: 'pin', label: 'PIN', icon: KeyRound },
  { id: 'pattern', label: 'Pattern', icon: Grid3X3 },
  { id: 'password', label: 'Password', icon: Lock },
];

// Coordinates inside a 180x180 SVG viewBox for the 3x3 pattern grid
const GRID_CENTERS: { x: number; y: number }[] = [
  { x: 30, y: 30 },
  { x: 90, y: 30 },
  { x: 150, y: 30 },
  { x: 30, y: 90 },
  { x: 90, y: 90 },
  { x: 150, y: 90 },
  { x: 30, y: 150 },
  { x: 90, y: 150 },
  { x: 150, y: 150 },
];

// Pleasant ascending frequencies per dot step (0..8)
const DOT_FREQUENCIES = [360, 415, 470, 525, 580, 635, 690, 745, 810];

let sharedAudioCtx: AudioContext | null = null;

function playPatternDotFeedback(stepIndex: number): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(16);
    }
    const AudioCtx =
      typeof window !== 'undefined'
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;
    if (!AudioCtx) return;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(
      DOT_FREQUENCIES[stepIndex % DOT_FREQUENCIES.length],
      now
    );
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function parsePatternSequence(value?: string): number[] {
  if (!value) return [];
  return value
    .split('-')
    .map((part) => parseInt(part, 10))
    .filter((num) => Number.isInteger(num) && num >= 0 && num <= 8);
}

export function formatPatternSequence(value?: string): string {
  const dots = parsePatternSequence(value);
  return dots.map((d) => d + 1).join(' → ');
}

export function getLockTypeLabel(lockType?: DeviceLockType): string {
  switch (lockType) {
    case 'pin':
      return 'PIN Lock';
    case 'pattern':
      return 'Pattern Lock';
    case 'password':
      return 'Password Lock';
    default:
      return 'No Lock';
  }
}

function usePatternReplay(fullSequence: number[]) {
  const [replayCount, setReplayCount] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopReplay = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setReplayCount(null);
  }, []);

  const startReplay = useCallback(() => {
    if (fullSequence.length === 0) return;
    stopReplay();
    let step = 1;
    setReplayCount(1);
    playPatternDotFeedback(0);
    if (fullSequence.length === 1) {
      timerRef.current = window.setTimeout(() => {
        setReplayCount(null);
        timerRef.current = null;
      }, 650);
      return;
    }
    timerRef.current = window.setInterval(() => {
      step += 1;
      if (step <= fullSequence.length) {
        setReplayCount(step);
        playPatternDotFeedback(step - 1);
      } else {
        stopReplay();
      }
    }, 380);
  }, [fullSequence, stopReplay]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  const visibleSequence =
    replayCount !== null ? fullSequence.slice(0, replayCount) : fullSequence;

  return {
    visibleSequence,
    isReplaying: replayCount !== null,
    startReplay,
    stopReplay,
  };
}

interface DevicePatternPreviewProps {
  pattern: string;
  size?: number;
}

export const DevicePatternPreview: React.FC<DevicePatternPreviewProps> = ({
  pattern,
  size = 152,
}) => {
  const fullSequence = parsePatternSequence(pattern);
  const { visibleSequence, isReplaying, startReplay } = usePatternReplay(fullSequence);

  return (
    <div className="inline-flex flex-col items-center gap-2.5 rounded-xl bg-[#060A12] border border-slate-800 p-3">
      <svg
        width={size}
        height={size}
        viewBox="0 0 180 180"
        className="select-none"
        aria-label={`Pattern lock sequence ${formatPatternSequence(pattern)}`}
      >
        {/* Connecting lines */}
        {visibleSequence.map((dotIdx, i) => {
          if (i === 0) return null;
          const prev = GRID_CENTERS[visibleSequence[i - 1]];
          const curr = GRID_CENTERS[dotIdx];
          return (
            <line
              key={`line-${visibleSequence[i - 1]}-${dotIdx}-${i}`}
              x1={prev.x}
              y1={prev.y}
              x2={curr.x}
              y2={curr.y}
              stroke="#3B82F6"
              strokeWidth="6"
              strokeLinecap="round"
              strokeOpacity="0.95"
            />
          );
        })}

        {/* 3x3 Dots */}
        {GRID_CENTERS.map((pt, idx) => {
          const order = visibleSequence.indexOf(idx);
          const selected = order !== -1;
          const isStart = order === 0;
          const isLatest = order === visibleSequence.length - 1 && isReplaying;
          return (
            <g key={idx}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isLatest ? 20 : selected ? 16 : 9}
                fill={selected ? (isStart ? '#2563EB' : '#1E3A8A') : '#1E293B'}
                stroke={isLatest ? '#BFDBFE' : selected ? '#60A5FA' : '#475569'}
                strokeWidth={selected ? 2.5 : 1.5}
              />
              {selected ? (
                <text
                  x={pt.x}
                  y={pt.y + 4.5}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {order + 1}
                </text>
              ) : (
                <circle cx={pt.x} cy={pt.y} r="3" fill="#64748B" />
              )}
            </g>
          );
        })}
      </svg>

      {fullSequence.length > 0 && (
        <div className="flex flex-col items-center gap-2 w-full">
          <p className="text-[11px] font-mono tabular-nums text-blue-300">
            {formatPatternSequence(pattern)}
          </p>
          <button
            type="button"
            onClick={startReplay}
            disabled={isReplaying}
            className="min-h-[34px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 px-3 text-xs font-semibold text-white cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {isReplaying ? 'Playing...' : 'Play Pattern'}
          </button>
        </div>
      )}
    </div>
  );
};

interface DeviceLockPickerProps {
  lockType: DeviceLockType;
  lockValue: string;
  onChange: (nextType: DeviceLockType, nextValue: string) => void;
}

export const DeviceLockPicker: React.FC<DeviceLockPickerProps> = ({
  lockType,
  lockValue,
  onChange,
}) => {
  const [showSecret, setShowSecret] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const fullSequence = parsePatternSequence(lockValue);
  const sequenceRef = useRef<number[]>(fullSequence);
  const { visibleSequence, isReplaying, startReplay, stopReplay } =
    usePatternReplay(fullSequence);

  const getNearestDot = useCallback((clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { dot: null as number | null, svgPos: null as { x: number; y: number } | null };

    const x = ((clientX - rect.left) / rect.width) * 180;
    const y = ((clientY - rect.top) / rect.height) * 180;

    let closest: number | null = null;
    let minDist = 26;
    for (let i = 0; i < GRID_CENTERS.length; i += 1) {
      const dx = x - GRID_CENTERS[i].x;
      const dy = y - GRID_CENTERS[i].y;
      const dist = Math.hypot(dx, dy);
      if (dist <= minDist) {
        minDist = dist;
        closest = i;
      }
    }
    return { dot: closest, svgPos: { x, y } };
  }, []);

  const addDot = useCallback(
    (dotIdx: number) => {
      if (sequenceRef.current.includes(dotIdx)) return;
      const next = [...sequenceRef.current, dotIdx];
      sequenceRef.current = next;
      playPatternDotFeedback(next.length - 1);
      onChange('pattern', next.join('-'));
    },
    [onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    stopReplay();
    e.currentTarget.setPointerCapture(e.pointerId);
    const { dot, svgPos } = getNearestDot(e.clientX, e.clientY);
    sequenceRef.current = [];
    setIsDrawing(true);
    setPointerPos(svgPos);
    if (dot !== null) {
      sequenceRef.current = [dot];
      playPatternDotFeedback(0);
      onChange('pattern', String(dot));
    } else {
      onChange('pattern', '');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const { dot, svgPos } = getNearestDot(e.clientX, e.clientY);
    setPointerPos(svgPos);
    if (dot !== null) {
      addDot(dot);
    }
  };

  const finishDrawing = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawing) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDrawing(false);
    setPointerPos(null);
  };

  const handleSelectType = (nextType: DeviceLockType) => {
    if (nextType === lockType) return;
    stopReplay();
    sequenceRef.current = [];
    setShowSecret(false);
    onChange(nextType, '');
  };

  const handleClearPattern = () => {
    stopReplay();
    sequenceRef.current = [];
    setPointerPos(null);
    onChange('pattern', '');
  };

  const activeSequence = isDrawing ? fullSequence : visibleSequence;

  return (
    <div className="space-y-2.5 pt-1">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-slate-300">
          Device Screen Lock (PIN / Pattern)
        </label>
        {lockType !== 'none' && lockValue && (
          <span className="text-[11px] font-medium text-blue-400">
            {getLockTypeLabel(lockType)} saved
          </span>
        )}
      </div>

      {/* 4-option Lock Type Selector */}
      <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[#060A12] border border-slate-800 p-1">
        {LOCK_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = lockType === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectType(opt.id)}
              className={`min-h-[38px] flex items-center justify-center gap-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-[#0D1526]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* PIN Input */}
      {lockType === 'pin' && (
        <div className="relative">
          <input
            type={showSecret ? 'text' : 'password'}
            inputMode="numeric"
            maxLength={12}
            value={lockValue}
            onChange={(e) => onChange('pin', e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="Enter customer PIN (e.g. 1234 or 258099)"
            className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 pl-3.5 pr-11 text-sm font-mono tracking-widest text-white placeholder:tracking-normal placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            type="button"
            onClick={() => setShowSecret((s) => !s)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white cursor-pointer"
            aria-label={showSecret ? 'Hide PIN' : 'Show PIN'}
          >
            {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      )}

      {/* Password Input */}
      {lockType === 'password' && (
        <div className="relative">
          <input
            type={showSecret ? 'text' : 'password'}
            maxLength={40}
            value={lockValue}
            onChange={(e) => onChange('password', e.target.value)}
            placeholder="Enter screen lock password"
            className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 pl-3.5 pr-11 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            type="button"
            onClick={() => setShowSecret((s) => !s)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white cursor-pointer"
            aria-label={showSecret ? 'Hide password' : 'Show password'}
          >
            {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      )}

      {/* Interactive 3x3 Android Pattern Grid with Sound + Replay */}
      {lockType === 'pattern' && (
        <div className="rounded-xl bg-[#060A12] border border-slate-800 p-4 flex flex-col sm:flex-row items-center gap-4">
          <svg
            ref={svgRef}
            width={180}
            height={180}
            viewBox="0 0 180 180"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrawing}
            onPointerCancel={finishDrawing}
            className="shrink-0 touch-none select-none cursor-crosshair rounded-xl bg-[#0D1526] border border-slate-800/90"
            aria-label="Draw customer screen lock pattern"
          >
            {/* Completed line segments */}
            {activeSequence.map((dotIdx, i) => {
              if (i === 0) return null;
              const prev = GRID_CENTERS[activeSequence[i - 1]];
              const curr = GRID_CENTERS[dotIdx];
              return (
                <line
                  key={`seg-${activeSequence[i - 1]}-${dotIdx}-${i}`}
                  x1={prev.x}
                  y1={prev.y}
                  x2={curr.x}
                  y2={curr.y}
                  stroke="#3B82F6"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeOpacity="0.95"
                />
              );
            })}

            {/* Active trailing stroke */}
            {isDrawing && pointerPos && fullSequence.length > 0 && (
              <line
                x1={GRID_CENTERS[fullSequence[fullSequence.length - 1]].x}
                y1={GRID_CENTERS[fullSequence[fullSequence.length - 1]].y}
                x2={pointerPos.x}
                y2={pointerPos.y}
                stroke="#60A5FA"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="6 4"
                strokeOpacity="0.7"
              />
            )}

            {/* 9 Pattern Nodes */}
            {GRID_CENTERS.map((pt, idx) => {
              const order = activeSequence.indexOf(idx);
              const selected = order !== -1;
              const isStart = order === 0;
              const isLatest = order === activeSequence.length - 1 && (isReplaying || isDrawing);
              return (
                <g key={idx}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isLatest ? 21 : selected ? 18 : 14}
                    fill={selected ? (isStart ? '#2563EB' : '#1D4ED8') : '#131E36'}
                    stroke={isLatest ? '#DBEAFE' : selected ? '#93C5FD' : '#334155'}
                    strokeWidth={selected ? 2.5 : 1.5}
                  />
                  {selected ? (
                    <text
                      x={pt.x}
                      y={pt.y + 4.5}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="13"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {order + 1}
                    </text>
                  ) : (
                    <circle cx={pt.x} cy={pt.y} r="4" fill="#64748B" />
                  )}
                </g>
              );
            })}
          </svg>

          <div className="flex-1 text-center sm:text-left space-y-2.5 w-full">
            <p className="text-xs text-slate-300 leading-relaxed">
              Swipe across the dots — plays a chime on each dot. Tap Play Pattern to replay it anytime.
            </p>
            <div className="rounded-lg bg-[#0D1526] border border-slate-800 px-3 py-2">
              <p className="text-[11px] text-slate-500">Pattern Order</p>
              <p className="text-xs font-mono tabular-nums text-blue-300 mt-0.5 min-h-[16px]">
                {fullSequence.length > 0 ? formatPatternSequence(lockValue) : 'Not drawn yet'}
              </p>
            </div>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2">
              <button
                type="button"
                onClick={startReplay}
                disabled={fullSequence.length === 0 || isReplaying}
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {isReplaying ? 'Playing...' : 'Play Pattern'}
              </button>
              <button
                type="button"
                onClick={handleClearPattern}
                disabled={fullSequence.length === 0}
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 px-3 text-xs font-semibold text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
