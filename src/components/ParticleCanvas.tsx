import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  isDot: boolean;
}

export interface ParticleCanvasHandle {
  burst: (normX: number, normY: number, colors: string[], count?: number) => void;
  burstAlongPoints: (
    points: ReadonlyArray<{ x: number; y: number }>,
    colors: string[],
    totalCount?: number
  ) => void;
}

interface ParticleCanvasProps {
  reducedMotion: boolean;
}

const POOL_SIZE = 140;

export const ParticleCanvas = forwardRef<ParticleCanvasHandle, ParticleCanvasProps>(
  function ParticleCanvas({ reducedMotion }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const poolRef = useRef<Particle[]>([]);
    const cursorRef = useRef(0);
    const rafRef = useRef<number | null>(null);
    const lastTimeRef = useRef<number>(0);
    const reducedRef = useRef(reducedMotion);
    reducedRef.current = reducedMotion;

    if (poolRef.current.length === 0) {
      for (let i = 0; i < POOL_SIZE; i++) {
        poolRef.current.push({
          active: false,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 1,
          size: 4,
          color: '#F59E0B',
          rotation: 0,
          vRot: 0,
          isDot: false,
        });
      }
    }

    const startLoop = () => {
      if (rafRef.current !== null) return;
      lastTimeRef.current = performance.now();

      const step = (now: number) => {
        const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
        lastTimeRef.current = now;

        const canvas = canvasRef.current;
        if (!canvas) {
          rafRef.current = null;
          return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          rafRef.current = null;
          return;
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        let aliveCount = 0;
        const pool = poolRef.current;

        for (let i = 0; i < pool.length; i++) {
          const p = pool[i];
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            continue;
          }
          aliveCount++;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 220 * dt;
          p.vx *= 0.95;
          p.rotation += p.vRot * dt;

          const t = 1 - p.life / p.maxLife;
          ctx.save();
          ctx.globalAlpha = Math.max(0, t);
          ctx.translate(p.x, p.y);
          ctx.fillStyle = p.color;

          const s = p.size * (0.45 + 0.55 * t);
          if (p.isDot) {
            ctx.beginPath();
            ctx.arc(0, 0, s * 0.65, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.rotate(p.rotation);
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.quadraticCurveTo(s * 0.25, -s * 0.25, s, 0);
            ctx.quadraticCurveTo(s * 0.25, s * 0.25, 0, s);
            ctx.quadraticCurveTo(-s * 0.25, s * 0.25, -s, 0);
            ctx.quadraticCurveTo(-s * 0.25, -s * 0.25, 0, -s);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        if (aliveCount > 0) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          ctx.clearRect(0, 0, w, h);
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(step);
    };

    const spawnAt = (
      cx: number,
      cy: number,
      colors: string[],
      count: number,
      speedScale = 1
    ) => {
      const palette = colors.length > 0 ? colors : ['#F59E0B', '#EC4899', '#10B981'];
      const pool = poolRef.current;

      for (let i = 0; i < count; i++) {
        const p = pool[cursorRef.current];
        cursorRef.current = (cursorRef.current + 1) % POOL_SIZE;
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
        const speed = (55 + Math.random() * 115) * speedScale;
        p.active = true;
        p.x = cx;
        p.y = cy;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - 40;
        p.life = 0;
        p.maxLife = 0.45 + Math.random() * 0.32;
        p.size = 4 + Math.random() * 4.2;
        p.color = palette[i % palette.length];
        p.rotation = Math.random() * Math.PI;
        p.vRot = (Math.random() - 0.5) * 7;
        p.isDot = i % 2 === 0;
      }
    };

    useImperativeHandle(ref, () => ({
      burst(normX: number, normY: number, colors: string[], count = 18) {
        if (reducedRef.current) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w === 0 || h === 0) return;

        spawnAt(normX * w, normY * h, colors, count);
        startLoop();
      },
      burstAlongPoints(points, colors, totalCount = 24) {
        if (reducedRef.current || points.length === 0) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w === 0 || h === 0) return;

        const perPoint = Math.max(3, Math.ceil(totalCount / points.length));
        for (const pt of points) {
          spawnAt(pt.x * w, pt.y * h, colors, perPoint, 0.85);
        }
        startLoop();
      },
    }));

    useEffect(() => {
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 h-full w-full"
      />
    );
  }
);
