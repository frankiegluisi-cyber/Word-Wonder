import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { VICTORY_EFFECTS } from '../game/shop';
import { TrailParticleShape, VictoryEffectId } from '../game/types';

type ParticleShape =
  | 'dot'
  | 'sparkle'
  | 'ribbon'
  | 'ring'
  | 'petal'
  | 'streak'
  | 'lantern'
  | 'ember'
  | 'prism'
  | 'star';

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
  trailSparkle: (
    normX: number,
    normY: number,
    colors: string[],
    shape?: TrailParticleShape
  ) => void;
}

interface ParticleCanvasProps {
  reducedMotion: boolean;
  ambientMode?: boolean;
  ambientColors?: string[];
  victoryFx?: VictoryEffectId;
}

const POOL_SIZE = 220;

export const ParticleCanvas = forwardRef<ParticleCanvasHandle, ParticleCanvasProps>(
  function ParticleCanvas(
    {
      reducedMotion,
      ambientMode = false,
      ambientColors = ['#F59E0B', '#FDE68A', '#FFFDF7'],
      victoryFx = 'storybook-confetti',
    },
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
    const victoryFxRef = useRef<VictoryEffectId>(victoryFx);
    victoryFxRef.current = victoryFx;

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

    const nextParticle = () => {
      const pool = poolRef.current;
      const p = pool[cursorRef.current];
      cursorRef.current = (cursorRef.current + 1) % POOL_SIZE;
      return p;
    };

    const spawnAmbientMote = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      const p = nextParticle();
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
          if (p.shape === 'petal') {
            p.x += Math.sin(p.life * 5.2 + i) * 12 * dt;
          }
          p.vy += p.gravity * dt;
          p.vx *= p.drag;
          p.rotation += p.vRot * dt;

          const progress = p.life / p.maxLife;
          const t = 1 - progress;
          const alpha = p.ambient
            ? Math.sin(progress * Math.PI) * 0.45
            : p.shape === 'lantern'
            ? Math.sin(Math.min(1, progress * 1.15) * Math.PI) * 0.92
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
            ctx.lineWidth = Math.max(1.4, s * 0.3);
            ctx.beginPath();
            ctx.arc(0, 0, s * (1.2 + progress * 2.1), 0, Math.PI * 2);
            ctx.stroke();
          } else if (p.shape === 'ribbon') {
            ctx.rotate(p.rotation);
            ctx.fillRect(-s * 0.75, -s * 0.28, s * 1.5, s * 0.56);
          } else if (p.shape === 'petal') {
            ctx.rotate(p.rotation);
            ctx.beginPath();
            ctx.moveTo(0, -s * 1.15);
            ctx.bezierCurveTo(s * 0.95, -s * 0.45, s * 0.85, s * 0.8, 0, s * 1.1);
            ctx.bezierCurveTo(-s * 0.85, s * 0.8, -s * 0.95, -s * 0.45, 0, -s * 1.15);
            ctx.closePath();
            ctx.fill();
          } else if (p.shape === 'ember') {
            const glowR = s * 2.15;
            const glow = ctx.createRadialGradient(0, 0, s * 0.12, 0, 0, glowR);
            glow.addColorStop(0, '#FFFBEB');
            glow.addColorStop(0.38, p.color);
            glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, glowR, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFDF5';
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(1.1, s * 0.38), 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'prism') {
            ctx.rotate(p.rotation);
            ctx.beginPath();
            ctx.moveTo(0, -s * 1.25);
            ctx.lineTo(s * 0.82, 0);
            ctx.lineTo(0, s * 1.25);
            ctx.lineTo(-s * 0.82, 0);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.lineWidth = Math.max(0.8, s * 0.14);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
            ctx.beginPath();
            ctx.moveTo(0, -s * 0.58);
            ctx.lineTo(s * 0.32, 0);
            ctx.lineTo(0, s * 0.58);
            ctx.lineTo(-s * 0.32, 0);
            ctx.closePath();
            ctx.fill();
          } else if (p.shape === 'star') {
            ctx.rotate(p.rotation);
            const outerR = s * 1.22;
            const innerR = s * 0.48;
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
              const r = k % 2 === 0 ? outerR : innerR;
              const theta = (k * Math.PI) / 5 - Math.PI / 2;
              const sx = Math.cos(theta) * r;
              const sy = Math.sin(theta) * r;
              if (k === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
            ctx.beginPath();
            ctx.arc(0, 0, innerR * 0.45, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'lantern') {
            const radius = p.size * (0.9 + 0.25 * Math.sin(progress * Math.PI));
            const glow = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius * 2.1);
            glow.addColorStop(0, '#FFFBEB');
            glow.addColorStop(0.45, p.color);
            glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, radius * 2.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFBEB';
            ctx.beginPath();
            ctx.roundRect(-radius * 0.52, -radius * 0.68, radius * 1.04, radius * 1.36, radius * 0.35);
            ctx.fill();
          } else if (p.shape === 'streak') {
            const angle = Math.atan2(p.vy, p.vx);
            ctx.rotate(angle);
            const len = s * 3.6;
            const grad = ctx.createLinearGradient(-len, 0, 0, 0);
            grad.addColorStop(0, 'rgba(255,255,255,0)');
            grad.addColorStop(0.65, p.color);
            grad.addColorStop(1, '#FFFFFF');
            ctx.strokeStyle = grad;
            ctx.lineWidth = Math.max(1.8, s * 0.48);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-len, 0);
            ctx.lineTo(0, 0);
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2);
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
      isCelebration = false
    ) => {
      const fx = victoryFxRef.current;
      const fxPalette = VICTORY_EFFECTS[fx]?.palette ?? [];
      const palette =
        isCelebration && fxPalette.length > 0
          ? fxPalette
          : colors.length > 0
          ? colors
          : fxPalette.length > 0
          ? fxPalette
          : ['#F59E0B', '#EC4899', '#10B981'];

      for (let i = 0; i < count; i++) {
        const p = nextParticle();
        p.active = true;
        p.ambient = false;
        p.color = palette[i % palette.length];
        p.rotation = Math.random() * Math.PI * 2;
        p.life = 0;

        if (fx === 'lantern-glow') {
          const isLantern = isCelebration ? i % 3 === 0 : i % 4 === 0;
          const spreadAngle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
          const speed = (isLantern ? 28 + Math.random() * 44 : 45 + Math.random() * 90) * speedScale;
          p.x = cx + (Math.random() - 0.5) * (isCelebration ? 36 : 10);
          p.y = cy + (Math.random() - 0.5) * 18;
          p.vx = Math.cos(spreadAngle) * speed * (isLantern ? 0.55 : 0.9);
          p.vy = isLantern ? -(75 + Math.random() * 68) : Math.sin(spreadAngle) * speed - 65;
          p.gravity = isLantern ? -55 : -24;
          p.drag = 0.975;
          p.maxLife = isLantern ? 1.05 + Math.random() * 0.45 : 0.65 + Math.random() * 0.35;
          p.size = isLantern ? 6.5 + Math.random() * 3.5 : 3.2 + Math.random() * 3;
          p.vRot = (Math.random() - 0.5) * 2.5;
          p.shape = isLantern ? 'lantern' : 'sparkle';
        } else if (fx === 'petal-shower') {
          const spreadAngle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
          const speed = (40 + Math.random() * 88) * speedScale;
          p.x = cx + (Math.random() - 0.5) * 22;
          p.y = cy + (Math.random() - 0.5) * 14;
          p.vx = Math.cos(spreadAngle) * speed * 1.15;
          p.vy = Math.sin(spreadAngle) * speed * 0.7 - 58;
          p.gravity = 65;
          p.drag = 0.985;
          p.maxLife = 0.95 + Math.random() * 0.55;
          p.size = 5 + Math.random() * 4.2;
          p.vRot = (Math.random() - 0.5) * 5.2;
          p.shape = i % 5 === 0 ? 'sparkle' : 'petal';
        } else if (fx === 'prism-fireworks') {
          const isRing = isCelebration && i % 6 === 0;
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.32;
          const speed = (isRing ? 8 : 88 + Math.random() * 140) * speedScale;
          p.x = cx;
          p.y = cy;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed - (isRing ? 0 : 28);
          p.gravity = isRing ? 0 : 195;
          p.drag = isRing ? 1 : 0.94;
          p.maxLife = isRing ? 0.62 : 0.58 + Math.random() * 0.34;
          p.size = isRing ? 9 + Math.random() * 5 : 4.2 + Math.random() * 4.2;
          p.vRot = (Math.random() - 0.5) * 9;
          p.shape = isRing ? 'ring' : i % 3 === 0 ? 'sparkle' : i % 3 === 1 ? 'dot' : 'ribbon';
        } else if (fx === 'comet-rain') {
          const isComet = isCelebration ? i % 2 === 0 : i % 3 === 0;
          if (isComet) {
            p.x = cx + (Math.random() - 0.5) * (isCelebration ? 90 : 26) + 35;
            p.y = cy + (Math.random() - 0.5) * (isCelebration ? 70 : 22) - 45;
            const speed = (180 + Math.random() * 130) * speedScale;
            p.vx = -speed * 0.82;
            p.vy = speed * 0.68;
            p.gravity = 40;
            p.drag = 0.988;
            p.maxLife = 0.52 + Math.random() * 0.28;
            p.size = 4.6 + Math.random() * 3.4;
            p.vRot = 0;
            p.shape = 'streak';
          } else {
            const angle = (Math.PI * 2 * i) / count;
            const speed = (55 + Math.random() * 105) * speedScale;
            p.x = cx;
            p.y = cy;
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed - 24;
            p.gravity = 130;
            p.drag = 0.96;
            p.maxLife = 0.5 + Math.random() * 0.32;
            p.size = 3.5 + Math.random() * 3.5;
            p.vRot = (Math.random() - 0.5) * 7;
            p.shape = 'sparkle';
          }
        } else {
          // Default storybook-confetti
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
          const speed = (60 + Math.random() * 125) * speedScale;
          p.x = cx;
          p.y = cy;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed - 44;
          p.gravity = 225;
          p.drag = 0.95;
          p.maxLife = 0.48 + Math.random() * 0.36;
          p.size = 4 + Math.random() * 4.5;
          p.vRot = (Math.random() - 0.5) * 8;
          if (isCelebration) {
            const mod = i % 4;
            p.shape = mod === 0 ? 'sparkle' : mod === 1 ? 'ribbon' : mod === 2 ? 'dot' : 'ring';
          } else {
            p.shape = i % 2 === 0 ? 'dot' : 'sparkle';
          }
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

        const fx = victoryFxRef.current;
        const burstPoints =
          fx === 'comet-rain'
            ? [
                { x: 0.35, y: 0.22 },
                { x: 0.68, y: 0.2 },
                { x: 0.88, y: 0.36 },
                { x: 0.52, y: 0.48 },
                { x: 0.78, y: 0.64 },
              ]
            : fx === 'lantern-glow'
            ? [
                { x: 0.2, y: 0.78 },
                { x: 0.5, y: 0.84 },
                { x: 0.8, y: 0.78 },
                { x: 0.36, y: 0.56 },
                { x: 0.64, y: 0.56 },
              ]
            : stars === 3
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

        const countPerBurst = stars === 3 ? 24 : stars === 2 ? 18 : 14;
        const fxColors = VICTORY_EFFECTS[fx]?.palette ?? [];
        const celebColors =
          fx === 'storybook-confetti'
            ? ['#F59E0B', '#FDE047', '#FB923C', ...colors]
            : fxColors;
        for (const pt of burstPoints) {
          spawnAt(pt.x * w, pt.y * h, celebColors, countPerBurst, 1.15, true);
        }
        startLoop();
      },
      trailSparkle(
        normX: number,
        normY: number,
        colors: string[],
        shape: TrailParticleShape = 'sparkle'
      ) {
        if (reducedRef.current) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w === 0 || h === 0) return;

        const palette =
          colors.length > 0 ? colors : ['#F59E0B', '#FDE68A', '#FFFDF7'];
        const count = 2 + (Math.random() < 0.5 ? 1 : 0);
        const cx = normX * w;
        const cy = normY * h;

        for (let i = 0; i < count; i++) {
          const p = nextParticle();
          p.active = true;
          p.ambient = false;
          p.life = 0;
          p.color = palette[Math.floor(Math.random() * palette.length)];
          p.x = cx + (Math.random() - 0.5) * 14;
          p.y = cy + (Math.random() - 0.5) * 14;

          if (shape === 'ember') {
            const driftAngle = -Math.PI / 2 + (Math.random() - 0.5) * 1.15;
            const speed = 18 + Math.random() * 34;
            p.vx = Math.cos(driftAngle) * speed;
            p.vy = Math.sin(driftAngle) * speed;
            p.gravity = -48;
            p.drag = 0.975;
            p.maxLife = 0.55 + Math.random() * 0.35;
            p.size = 3.2 + Math.random() * 2.6;
            p.rotation = 0;
            p.vRot = 0;
            p.shape = 'ember';
          } else if (shape === 'petal') {
            p.vx = (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 32);
            p.vy = -12 + Math.random() * 22;
            p.gravity = 55;
            p.drag = 0.985;
            p.maxLife = 0.65 + Math.random() * 0.38;
            p.size = 4.2 + Math.random() * 2.8;
            p.rotation = Math.random() * Math.PI * 2;
            p.vRot = (Math.random() - 0.5) * 4.5;
            p.shape = 'petal';
          } else if (shape === 'prism') {
            const angle = Math.random() * Math.PI * 2;
            const speed = 16 + Math.random() * 44;
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed - 12;
            p.gravity = 32;
            p.drag = 0.95;
            p.maxLife = 0.42 + Math.random() * 0.28;
            p.size = 4.2 + Math.random() * 2.8;
            p.rotation = Math.random() * Math.PI;
            p.vRot = (Math.random() - 0.5) * 5.6;
            p.shape = 'prism';
          } else if (shape === 'star') {
            const angle = Math.random() * Math.PI * 2;
            const speed = 18 + Math.random() * 46;
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed - 18;
            p.gravity = 42;
            p.drag = 0.955;
            p.maxLife = 0.46 + Math.random() * 0.3;
            p.size = 4.4 + Math.random() * 2.8;
            p.rotation = Math.random() * Math.PI * 2;
            p.vRot = (Math.random() < 0.5 ? -1 : 1) * (3.5 + Math.random() * 4.5);
            p.shape = 'star';
          } else {
            const angle = Math.random() * Math.PI * 2;
            const speed = 14 + Math.random() * 38;
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed - 14;
            p.gravity = 18;
            p.drag = 0.95;
            p.maxLife = 0.36 + Math.random() * 0.24;
            p.size = 3.8 + Math.random() * 2.8;
            p.rotation = Math.random() * Math.PI;
            p.vRot = (Math.random() - 0.5) * 3.8;
            p.shape = 'sparkle';
          }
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
