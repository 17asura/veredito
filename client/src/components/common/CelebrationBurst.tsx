import { useEffect, useState, type CSSProperties } from 'react';

interface CelebrationBurstProps {
  burstKey: number;
  label?: string;
}

interface Particle {
  id: number;
  tx: string;
  ty: string;
  rot: string;
  color: string;
  size: number;
  isCircle: boolean;
}

const PALETTE = [
  'var(--accent-secondary)',
  'var(--accent-warm)',
  'var(--accent-primary)',
  '#7FA3C7',
  '#8FC19D',
];

function createParticles(count: number): Particle[] {
  return Array.from({ length: count }, (_, idx) => {
    const angle = (Math.PI * 2 * idx) / count + (Math.random() * 0.35 - 0.175);
    const distance = 48 + Math.random() * 68;
    const tx = `${Math.round(Math.cos(angle) * distance)}px`;
    const ty = `${Math.round(Math.sin(angle) * distance - 12)}px`;
    const rot = `${Math.round(Math.random() * 240 - 120)}deg`;
    return {
      id: idx,
      tx,
      ty,
      rot,
      color: PALETTE[idx % PALETTE.length],
      size: 6 + (idx % 3) * 2,
      isCircle: idx % 2 === 0,
    };
  });
}

export function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // Dó5, Mi5, Sol5 — acorde calmo e luminoso

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);

      gain.gain.setValueAtTime(0.0001, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.045, now + i * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.45);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Ignora caso áudio automático esteja bloqueado
  }
}

export function CelebrationBurst({ burstKey, label }: CelebrationBurstProps) {
  const [visible, setVisible] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (burstKey <= 0) return;
    setParticles(createParticles(16));
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 900);
    return () => window.clearTimeout(timer);
  }, [burstKey]);

  if (!visible) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
    >
      <div className="relative flex items-center justify-center">
        {particles.map((p) => (
          <span
            key={`${burstKey}-${p.id}`}
            className="animate-burst-particle absolute block"
            style={
              {
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: p.color,
                borderRadius: p.isCircle ? '9999px' : '2px',
                '--tx': p.tx,
                '--ty': p.ty,
                '--rot': p.rot,
              } as CSSProperties
            }
          />
        ))}
        {label && (
          <span
            className="animate-spring-pop rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-1.5 text-xs font-medium shadow-md"
            style={{ color: 'var(--accent-secondary)' }}
          >
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
