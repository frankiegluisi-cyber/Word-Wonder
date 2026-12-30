import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

type ParticleShape = 'dot' | 'sparkle' | 'ribbon' | 'ring';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: ParticleShape;
  ambient: boolean;
}

export interface ParticleCanvasHandle {
  burst: (normX: number, normY: number, colors: string[], count?: number) => void;
  burstAlongPoints: (
    points: ReadonlyArray<{ x: number; y: number }>,
    colors: string[],
    totalCount?: number
  ) => void;
  celebrateStars: (stars: 1 | 2 | 3, colors: string[]) => void;
}

interface ParticleCanvasProps {
  reducedMotion: boolean;
  ambientMode?: boolean;
  ambientColors?: string[];
}

const POOL_SIZE = 180;

export const ParticleCanvas = forwardRef<ParticleCanvasHandle, ParticleCanvasProps>(
  function ParticleCanvas(
    { reducedMotion, ambientMode = false, ambientColors = ['#F59E0B', '#FDE68A', '#FFFDF7'] },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const poolRef = useRef<Particle[]>([]);
    const cursorRef = useRef(0);
    const rafRef = useRef<number | null>(null);
    const lastTimeRef = useRef<number>(0);
    const ambientTimerRef = useRef<number>(0);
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
          gravity: 220,
          drag: 0.95,
          life: 0,
          maxLife: 1,
          size: 4,
          color: '#F59E0B',
          rotation: 0,
          vRot: 0,
          shape: 'dot',
          ambient: false,
        });
      }
    }

    const spawnAmbientMote = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      const pool = poolRef.current;
      const p = pool[cursorRef.current];
      cursorRef.current = (cursorRef.current + 1) % POOL_SIZE;
      const palette =
        ambientColors.length > 0 ? ambientColors : ['#F59E0B', '#FDE68A', '#FFFDF7'];

      p.active = true;
      p.ambient = true;
      p.x = Math.random() * w;
      p.y = h * (0.25 + Math.random() * 0.75);
      p.vx = (Math.random() - 0.5) * 14;
      p.vy = -(10 + Math.random() * 18);
      p.gravity = -1.5;
      p.drag = 0.995;
      p.life = 0;
      p.maxLife = 3.2 + Math.random() * 2.4;
      p.size = 2.2 + Math.random() * 2.6;
      p.color = palette[Math.floor(Math.random() * palette.length)];
      p.rotation = Math.random() * Math.PI;
      p.vRot = (Math.random() - 0.5) * 1.2;
      p.shape = Math.random() < 0.38 ? 'sparkle' : 'dot';
    };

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

        if (ambientMode && !reducedRef.current) {
          ambientTimerRef.current += dt;
          if (ambientTimerRef.current >= 0.32) {
            ambientTimerRef.current = 0;
            spawnAmbientMote(w, h);
          }
        }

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
          p.vy += p.gravity * dt;
          p.vx *= p.drag;
          p.rotation += p.vRot * dt;

          const progress = p.life / p.maxLife;
          const t = 1 - progress;
          const alpha = p.ambient
            ? Math.sin(progress * Math.PI) * 0.45
            : Math.max(0, t);

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = p.color;

          const s = p.ambient ? p.size : p.size * (0.45 + 0.55 * t);
          if (p.shape === 'dot') {
            ctx.beginPath();
            ctx.arc(0, 0, s * 0.65, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'ring') {
            ctx.lineWidth = Math.max(1.2, s * 0.28);
            ctx.beginPath();
            ctx.arc(0, 0, s * (1.2 + progress * 0.8), 0, Math.PI * 2);
            ctx.stroke();
          } else if (p.shape === 'ribbon') {
            ctx.rotate(p.rotation);
            ctx.fillRect(-s * 0.75, -s * 0.28, s * 1.5, s * 0.56);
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

        if (aliveCount > 0 || (ambientMode && !reducedRef.current)) {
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
      speedScale = 1,
      includeRibbons = false
    ) => {
      const palette = colors.length > 0 ? colors : ['#F59E0B', '#EC4899', '#10B981'];
      const pool = poolRef.current;

      for (let i = 0; i < count; i++) {
        const p = pool[cursorRef.current];
        cursorRef.current = (cursorRef.current + 1) % POOL_SIZE;
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
        const speed = (60 + Math.random() * 125) * speedScale;
        p.active = true;
        p.ambient = false;
        p.x = cx;
        p.y = cy;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - 44;
        p.gravity = 225;
        p.drag = 0.95;
        p.life = 0;
        p.maxLife = 0.48 + Math.random() * 0.36;
        p.size = 4 + Math.random() * 4.5;
        p.color = palette[i % palette.length];
        p.rotation = Math.random() * Math.PI;
        p.vRot = (Math.random() - 0.5) * 8;
        if (includeRibbons) {
          const mod = i % 4;
          p.shape = mod === 0 ? 'sparkle' : mod === 1 ? 'ribbon' : mod === 2 ? 'dot' : 'ring';
        } else {
          p.shape = i % 2 === 0 ? 'dot' : 'sparkle';
        }
      }
    };

    useEffect(() => {
      if (ambientMode && !reducedMotion) {
        const canvas = canvasRef.current;
        if (canvas && canvas.clientWidth > 0 && canvas.clientHeight > 0) {
          for (let i = 0; i < 10; i++) {
            spawnAmbientMote(canvas.clientWidth, canvas.clientHeight);
          }
        }
        startLoop();
      }
    }, [ambientMode, reducedMotion]);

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
          spawnAt(pt.x * w, pt.y * h, colors, perPoint, 0.88);
        }
        startLoop();
      },
      celebrateStars(stars, colors) {
        if (reducedRef.current) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w === 0 || h === 0) return;

        const burstPoints =
          stars === 3
            ? [
                { x: 0.22, y: 0.3 },
                { x: 0.78, y: 0.3 },
                { x: 0.5, y: 0.5 },
                { x: 0.25, y: 0.72 },
                { x: 0.75, y: 0.72 },
              ]
            : stars === 2
            ? [
                { x: 0.3, y: 0.35 },
                { x: 0.7, y: 0.35 },
                { x: 0.5, y: 0.6 },
              ]
            : [
                { x: 0.5, y: 0.45 },
                { x: 0.35, y: 0.6 },
              ];

        const countPerBurst = stars === 3 ? 22 : stars === 2 ? 16 : 14;
        const celebColors = ['#F59E0B', '#FDE047', '#FB923C', ...colors];
        for (const pt of burstPoints) {
          spawnAt(pt.x * w, pt.y * h, celebColors, countPerBurst, 1.15, true);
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
