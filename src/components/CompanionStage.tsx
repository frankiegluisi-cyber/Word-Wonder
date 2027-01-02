import { useEffect, useId, useRef, useState } from 'react';
import { CompanionId, CompanionStyleId } from '../game/types';

export interface CompanionStageProps {
  companionId: CompanionId;
  styleId: CompanionStyleId;
  enabled: boolean;
  reducedMotion: boolean;
  wordFoundToken: number;
  combo: number;
  bonusToken: number;
  isVictory: boolean;
  peekToken: number;
  compact?: boolean;
}

interface CompanionStylePalette {
  biome: 'igloo' | 'pine' | 'lantern';
  scarfPrimary: string;
  scarfStripe: string;
  scarfShadow: string;
  groundTop: string;
  groundBottom: string;
  groundRim: string;
  cardBgTop: string;
  cardBgBottom: string;
  accentSpark: string;
}

const STYLE_PALETTES: Record<CompanionStyleId, CompanionStylePalette> = {
  'theme-igloo': {
    biome: 'igloo',
    scarfPrimary: '#38BDF8',
    scarfStripe: '#E0F2FE',
    scarfShadow: '#0284C7',
    groundTop: '#F0F9FF',
    groundBottom: '#E0F2FE',
    groundRim: '#BAE6FD',
    cardBgTop: '#E0F2FE',
    cardBgBottom: '#F8FAFC',
    accentSpark: '#38BDF8',
  },
  'theme-pine': {
    biome: 'pine',
    scarfPrimary: '#D97706',
    scarfStripe: '#FDE68A',
    scarfShadow: '#92400E',
    groundTop: '#ECFDF5',
    groundBottom: '#D1FAE5',
    groundRim: '#86EFAC',
    cardBgTop: '#DCFCE7',
    cardBgBottom: '#F7FEE7',
    accentSpark: '#F59E0B',
  },
  'theme-lantern': {
    biome: 'lantern',
    scarfPrimary: '#E11D48',
    scarfStripe: '#FDE68A',
    scarfShadow: '#9F1239',
    groundTop: '#FEF3C7',
    groundBottom: '#FDE68A',
    groundRim: '#F59E0B',
    cardBgTop: '#312E81',
    cardBgBottom: '#4338CA',
    accentSpark: '#FDE68A',
  },
  'scarf-berry': {
    biome: 'igloo',
    scarfPrimary: '#E11D48',
    scarfStripe: '#FDA4AF',
    scarfShadow: '#9F1239',
    groundTop: '#F0F9FF',
    groundBottom: '#E0F2FE',
    groundRim: '#BAE6FD',
    cardBgTop: '#FFE4E6',
    cardBgBottom: '#F8FAFC',
    accentSpark: '#F43F5E',
  },
  'scarf-sky': {
    biome: 'igloo',
    scarfPrimary: '#0284C7',
    scarfStripe: '#BAE6FD',
    scarfShadow: '#075985',
    groundTop: '#F0F9FF',
    groundBottom: '#E0F2FE',
    groundRim: '#BAE6FD',
    cardBgTop: '#E0F2FE',
    cardBgBottom: '#F0F9FF',
    accentSpark: '#0EA5E9',
  },
  'scarf-gold': {
    biome: 'igloo',
    scarfPrimary: '#D97706',
    scarfStripe: '#FDE68A',
    scarfShadow: '#92400E',
    groundTop: '#F0F9FF',
    groundBottom: '#E0F2FE',
    groundRim: '#BAE6FD',
    cardBgTop: '#FEF3C7',
    cardBgBottom: '#F8FAFC',
    accentSpark: '#F59E0B',
  },
};

function getStylePalette(styleId: CompanionStyleId): CompanionStylePalette {
  return STYLE_PALETTES[styleId] ?? STYLE_PALETTES['theme-igloo'];
}

interface PenguinProps {
  variant: 'pip' | 'pebble';
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  palette: CompanionStylePalette;
  blinking: boolean;
  happyEyes: boolean;
  animClass?: string;
  animDelayMs?: number;
  sliding?: boolean;
  waving?: boolean;
}

function ChibiPenguin({
  variant,
  x,
  y,
  scale = 1,
  facing = 1,
  palette,
  blinking,
  happyEyes,
  animClass = '',
  animDelayMs = 0,
  sliding = false,
  waving = false,
}: PenguinProps) {
  const isPebble = variant === 'pebble';
  const bodyFill = isPebble ? '#26384E' : '#1E293B';
  const bodySheen = isPebble ? '#47617E' : '#3B4B63';
  const s = isPebble ? scale * 0.88 : scale;

  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`}>
      {/* Soft contact shadow anchored under feet */}
      <ellipse cx={0} cy={0.5} rx={12.5} ry={2.4} fill="rgba(15, 23, 42, 0.14)" />

      {/* Sliding swoop glints when belly-sliding */}
      {sliding && (
        <g stroke="#7DD3FC" strokeWidth={1.3} strokeLinecap="round" opacity={0.85}>
          <path d="M -21 -2 Q -16 -3 -12 -1.8" fill="none" />
          <path d="M -24 -6 Q -18 -6.6 -14.5 -5.4" fill="none" opacity={0.65} />
        </g>
      )}

      <g
        className={animClass || undefined}
        style={
          animClass
            ? {
                transformBox: 'fill-box',
                transformOrigin: '50% 100%',
                animationDelay: animDelayMs ? `${animDelayMs}ms` : undefined,
              }
            : undefined
        }
      >
        <g transform={`scale(${facing}, 1)`}>
          {/* Back flipper */}
          <path
            d="M -11 -20.5 C -17.5 -17 -19.5 -10.5 -15 -9 C -12.5 -8.2 -10.8 -12.5 -10.5 -16.5 Z"
            fill={bodyFill}
            stroke="#0F172A"
            strokeWidth={1.05}
            strokeLinejoin="round"
          />

          {/* Cozy amber webbed feet */}
          <g fill="#F59E0B" stroke="#B45309" strokeWidth={0.9}>
            <ellipse cx={-6.2} cy={-1.8} rx={4.9} ry={2.5} />
            <ellipse cx={6.2} cy={-1.8} rx={4.9} ry={2.5} />
          </g>
          <path
            d="M -7.6 -0.7 L -6.8 -2.3 M -4.9 -0.7 L -5.4 -2.2 M 4.9 -0.7 L 5.4 -2.2 M 7.6 -0.7 L 6.8 -2.3"
            stroke="#D97706"
            strokeWidth={0.75}
            strokeLinecap="round"
          />

          {/* Pebble's tiny feather head tuft */}
          {isPebble && (
            <path
              d="M -0.5 -35.8 C -1.5 -39.5 -4.2 -40.8 -5.4 -39.2 C -3 -39 -2.2 -37.5 -1.4 -35.6 M 0.6 -36 C 1.2 -39.8 3.6 -40.8 4.4 -38.8"
              fill={bodyFill}
              stroke="#0F172A"
              strokeWidth={1.1}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Rounded teardrop body */}
          <path
            d={
              isPebble
                ? 'M -14.2 -6.5 C -15.6 -18.5 -11.4 -34.2 0 -35.6 C 11.4 -34.2 15.6 -18.5 14.2 -6.5 C 12.6 -2.2 -12.6 -2.2 -14.2 -6.5 Z'
                : 'M -13.2 -6 C -14.6 -19 -10.8 -36 0 -37.8 C 10.8 -36 14.6 -19 13.2 -6 C 11.8 -2.2 -11.8 -2.2 -13.2 -6 Z'
            }
            fill={bodyFill}
            stroke="#0F172A"
            strokeWidth={1.2}
            strokeLinejoin="round"
          />

          {/* Subtle crown sheen */}
          <path
            d="M -8 -30.5 C -6.5 -34 -3 -35.5 0.5 -35.2 C -2.8 -33.2 -5.5 -31.2 -8 -30.5 Z"
            fill={bodySheen}
            opacity={0.55}
          />

          {/* Warm cream belly */}
          <path
            d="M -9.4 -6.8 C -10 -15 -7.5 -21.2 -3.2 -21.2 C -1.4 -21.2 -0.5 -20.2 0 -19.6 C 0.5 -20.2 1.4 -21.2 3.2 -21.2 C 7.5 -21.2 10 -15 9.4 -6.8 C 8.4 -3.6 -8.4 -3.6 -9.4 -6.8 Z"
            fill="#FFFBF0"
          />
          {/* Subtle belly shadow curve */}
          <path
            d="M -7.6 -6.5 C -5.5 -4.4 5.5 -4.4 7.6 -6.5 C 5.5 -3.7 -5.5 -3.7 -7.6 -6.5 Z"
            fill="#ECE2CE"
          />

          {/* Soft cream face mask */}
          <ellipse cx={-4.1} cy={-26.4} rx={5.3} ry={5.1} fill="#FFFBF0" />
          <ellipse cx={4.1} cy={-26.4} rx={5.3} ry={5.1} fill="#FFFBF0" />
          <rect x={-4.2} y={-27} width={8.4} height={6.6} fill="#FFFBF0" />

          {/* Cozy knitted scarf tail */}
          <path
            d="M 4.8 -19.2 C 8.8 -17.8 11.2 -13 10.4 -8.2 L 6.5 -9 C 7.1 -12.6 5.6 -15.6 3.2 -17.6 Z"
            fill={palette.scarfPrimary}
            stroke={palette.scarfShadow}
            strokeWidth={0.75}
            strokeLinejoin="round"
          />
          <path
            d="M 7.1 -11.4 L 10.2 -10.8"
            stroke={palette.scarfStripe}
            strokeWidth={1.35}
            strokeLinecap="round"
          />
          {/* Scarf fringe */}
          <path
            d="M 7.2 -8.6 L 6.9 -7.1 M 8.6 -8.4 L 8.5 -6.8 M 9.9 -8.2 L 10 -6.7"
            stroke={palette.scarfStripe}
            strokeWidth={0.85}
            strokeLinecap="round"
          />

          {/* Cozy knitted scarf wrap */}
          <path
            d="M -11.2 -20.8 Q 0 -16.2 11.2 -20.8 Q 11.7 -17.5 10.6 -16 Q 0 -11.8 -10.6 -16 Q -11.7 -17.5 -11.2 -20.8 Z"
            fill={palette.scarfPrimary}
            stroke={palette.scarfShadow}
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
          {/* Knit stripe pattern across scarf */}
          <path
            d="M -7.6 -17.8 L -6.1 -17.2 M -2.4 -16.2 L -0.4 -15.9 M 3.1 -16.3 L 4.9 -16.8 M 7.7 -17.8 L 8.9 -18.3"
            stroke={palette.scarfStripe}
            strokeWidth={1.25}
            strokeLinecap="round"
          />

          {/* Front waving flipper */}
          <g transform={waving ? 'rotate(-52, 10.5, -19.5)' : 'rotate(-6, 10.5, -19.5)'}>
            <path
              d="M 10.4 -20.6 C 17 -18.2 19.6 -11.6 15.2 -9.4 C 12.6 -8.2 10.6 -12.6 10 -16.6 Z"
              fill={bodyFill}
              stroke="#0F172A"
              strokeWidth={1.05}
              strokeLinejoin="round"
            />
          </g>

          {/* Rosy cheeks */}
          <ellipse cx={-7} cy={-24.2} rx={2.15} ry={1.2} fill="#FB7185" opacity={0.58} />
          <ellipse cx={7} cy={-24.2} rx={2.15} ry={1.2} fill="#FB7185" opacity={0.58} />

          {/* Expressive eyes with procedural blink & joyful arcs */}
          {happyEyes ? (
            <g
              stroke="#0F172A"
              strokeWidth={1.6}
              strokeLinecap="round"
              fill="none"
            >
              <path d="M -6.8 -26.8 Q -4.6 -29.2 -2.4 -26.8" />
              <path d="M 2.4 -26.8 Q 4.6 -29.2 6.8 -26.8" />
            </g>
          ) : blinking ? (
            <g
              stroke="#0F172A"
              strokeWidth={1.5}
              strokeLinecap="round"
              fill="none"
            >
              <path d="M -6.7 -26.9 Q -4.6 -25.4 -2.5 -26.9" />
              <path d="M 2.5 -26.9 Q 4.6 -25.4 6.7 -26.9" />
            </g>
          ) : (
            <g>
              <circle cx={-4.6} cy={-27.1} r={2.05} fill="#0F172A" />
              <circle cx={4.6} cy={-27.1} r={2.05} fill="#0F172A" />
              <circle cx={-5.25} cy={-27.8} r={0.78} fill="#FFFFFF" />
              <circle cx={3.95} cy={-27.8} r={0.78} fill="#FFFFFF" />
              <circle cx={-3.95} cy={-26.2} r={0.34} fill="#E2E8F0" />
              <circle cx={5.25} cy={-26.2} r={0.34} fill="#E2E8F0" />
            </g>
          )}

          {/* Warm amber beak */}
          <path
            d="M -3.1 -25.4 Q 0 -27.4 3.1 -25.4 Q 0 -21.9 -3.1 -25.4 Z"
            fill="#F59E0B"
            stroke="#B45309"
            strokeWidth={0.75}
            strokeLinejoin="round"
          />
          <path
            d="M -1.7 -25.4 Q 0 -26.2 1.4 -25.5"
            stroke="#FDE68A"
            strokeWidth={0.7}
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </g>
    </g>
  );
}

interface ZookeeperProps {
  variant: 't' | 'e';
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  palette: CompanionStylePalette;
  blinking: boolean;
  happyEyes: boolean;
  animClass?: string;
  animDelayMs?: number;
  cheering?: boolean;
}

function ChibiZookeeper({
  variant,
  x,
  y,
  scale = 1,
  facing = 1,
  palette,
  blinking,
  happyEyes,
  animClass = '',
  animDelayMs = 0,
  cheering = false,
}: ZookeeperProps) {
  const isT = variant === 't';
  const skin = isT ? '#F7D4B8' : '#EFC19F';
  const skinStroke = isT ? '#8B5E42' : '#784E36';
  const hair = isT ? '#6F3F24' : '#3C2520';
  const hairHighlight = isT ? '#925A38' : '#5C3C33';
  const capMain = isT ? '#5F7A52' : '#334155';
  const capDark = isT ? '#415737' : '#1E293B';
  const capLight = isT ? '#739164' : '#475569';
  const pants = isT ? '#5A6B4C' : '#645A4A';
  const shirt = isT ? '#FFF8EB' : '#4E6580';
  const shirtStroke = isT ? '#C4B39A' : '#334357';

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Soft contact shadow */}
      <ellipse cx={0} cy={0.5} rx={11.5} ry={2.4} fill="rgba(15, 23, 42, 0.14)" />

      <g
        className={animClass || undefined}
        style={
          animClass
            ? {
                transformBox: 'fill-box',
                transformOrigin: '50% 100%',
                animationDelay: animDelayMs ? `${animDelayMs}ms` : undefined,
              }
            : undefined
        }
      >
        <g transform={`scale(${facing}, 1)`}>
          {/* T's warm chestnut ponytail tucked behind head */}
          {isT && (
            <g>
              <path
                d="M -8.6 -35.2 C -14.8 -34 -16.8 -27.2 -13.2 -23.5 C -11 -24.5 -10.5 -27.8 -10.4 -30.5 C -8.8 -30.2 -8 -32.2 -8.6 -35.2 Z"
                fill={hair}
                stroke="#432312"
                strokeWidth={0.9}
                strokeLinejoin="round"
              />
              <path
                d="M -12.8 -31.8 C -14 -29.8 -14 -27.6 -12.6 -25.8"
                stroke={hairHighlight}
                strokeWidth={1.1}
                strokeLinecap="round"
                fill="none"
              />
              {/* Hair tie matching scarf */}
              <ellipse
                cx={-9.6}
                cy={-33.8}
                rx={1.8}
                ry={2.2}
                fill={palette.scarfPrimary}
                stroke={palette.scarfShadow}
                strokeWidth={0.6}
              />
            </g>
          )}

          {/* Legs */}
          <rect x={-6.4} y={-10} width={5.2} height={7.2} rx={2} fill={pants} stroke="#2B3028" strokeWidth={0.85} />
          <rect x={1.2} y={-10} width={5.2} height={7.2} rx={2} fill={pants} stroke="#2B3028" strokeWidth={0.85} />

          {/* Sturdy zookeeper boots */}
          <path
            d="M -7.6 -1.4 C -7.6 -3.8 -5.4 -4.5 -1.4 -4.2 L -1.2 -1.2 C -1.2 -0.5 -7.6 -0.5 -7.6 -1.4 Z"
            fill="#4A3728"
            stroke="#2B1F16"
            strokeWidth={0.85}
          />
          <path
            d="M 1.2 -1.2 L 1.4 -4.2 C 5.4 -4.5 7.6 -3.8 7.6 -1.4 C 7.6 -0.5 1.2 -0.5 1.2 -1.2 Z"
            fill="#4A3728"
            stroke="#2B1F16"
            strokeWidth={0.85}
          />

          {/* Back arm */}
          <g transform={cheering ? 'rotate(-36, -8.5, -21.5)' : 'rotate(12, -8.5, -21.5)'}>
            <rect x={-12.5} y={-22.2} width={4.8} height={9.6} rx={2.4} fill={shirt} stroke={shirtStroke} strokeWidth={0.85} />
            <circle cx={-10.1} cy={-12.2} r={2.35} fill={skin} stroke={skinStroke} strokeWidth={0.75} />
          </g>

          {/* Torso */}
          <path
            d="M -8.6 -23.5 C -8.8 -16 -9.4 -11.8 -8.2 -9.4 L 8.2 -9.4 C 9.4 -11.8 8.8 -16 8.6 -23.5 Z"
            fill={shirt}
            stroke={shirtStroke}
            strokeWidth={0.95}
            strokeLinejoin="round"
          />

          {isT ? (
            <g>
              {/* Sage olive zookeeper vest */}
              <path
                d="M -8.2 -23.6 L -2.6 -23.6 L -0.4 -18.5 L 2.6 -23.6 L 8.2 -23.6 C 8.8 -18 9 -13.2 8.2 -9.6 L -8.2 -9.6 C -9 -13.2 -8.8 -18 -8.2 -23.6 Z"
                fill={capMain}
                stroke={capDark}
                strokeWidth={0.9}
                strokeLinejoin="round"
              />
              {/* Vest center seam & wooden buttons */}
              <line x1={0} y1={-18.2} x2={0} y2={-9.8} stroke={capDark} strokeWidth={0.75} />
              <circle cx={0} cy={-15.6} r={0.85} fill="#E5C199" />
              <circle cx={0} cy={-12.6} r={0.85} fill="#E5C199" />
              {/* Utility vest pocket */}
              <rect x={2.4} y={-15.2} width={4.2} height={3.5} rx={0.9} fill={capLight} stroke={capDark} strokeWidth={0.6} />
              <rect x={-6.6} y={-15.2} width={4.2} height={3.5} rx={0.9} fill={capLight} stroke={capDark} strokeWidth={0.6} />
            </g>
          ) : (
            <g>
              {/* Rolled-sleeve navy-slate shirt details */}
              <path d="M -3.6 -23.5 L 0 -19.2 L 3.6 -23.5" fill="none" stroke={capDark} strokeWidth={0.9} strokeLinejoin="round" />
              {/* Chest pocket + warm amber badge */}
              <rect x={-6.2} y={-17.2} width={4.2} height={3.6} rx={0.8} fill="#5C7492" stroke="#334357" strokeWidth={0.6} />
              <circle cx={4.2} cy={-15.8} r={2.25} fill="#F59E0B" stroke="#B45309" strokeWidth={0.65} />
              <circle cx={4.2} cy={-15.8} r={0.8} fill="#FFFBEB" />
              {/* Subtle utility belt */}
              <rect x={-8.4} y={-11.2} width={16.8} height={2.1} rx={0.8} fill="#5D4037" />
              <rect x={-1.8} y={-11.5} width={3.6} height={2.7} rx={0.6} fill="#F59E0B" stroke="#92400E" strokeWidth={0.55} />
            </g>
          )}

          {/* Belt on T */}
          {isT && (
            <g>
              <rect x={-8.3} y={-11.1} width={16.6} height={1.9} rx={0.7} fill="#6D4C3D" />
              <rect x={-1.6} y={-11.4} width={3.2} height={2.5} rx={0.55} fill="#F59E0B" stroke="#92400E" strokeWidth={0.55} />
            </g>
          )}

          {/* Cozy scarf */}
          <path
            d="M 3.6 -22.2 C 6.2 -20.8 7.5 -17.2 6.8 -14.2 L 4 -14.8 C 4.5 -17.2 3.6 -19.2 1.8 -20.6 Z"
            fill={palette.scarfPrimary}
            stroke={palette.scarfShadow}
            strokeWidth={0.65}
            strokeLinejoin="round"
          />
          <path
            d="M 4.4 -16.4 L 6.7 -15.9"
            stroke={palette.scarfStripe}
            strokeWidth={1.1}
            strokeLinecap="round"
          />
          <path
            d="M -8.8 -23.6 Q 0 -19.6 8.8 -23.6 Q 9 -21.2 8.2 -20.1 Q 0 -16.8 -8.2 -20.1 Q -9 -21.2 -8.8 -23.6 Z"
            fill={palette.scarfPrimary}
            stroke={palette.scarfShadow}
            strokeWidth={0.7}
            strokeLinejoin="round"
          />
          <path
            d="M -5.4 -21.1 L -3.9 -20.6 M -0.8 -19.9 L 0.9 -19.9 M 3.9 -20.5 L 5.4 -21"
            stroke={palette.scarfStripe}
            strokeWidth={1.1}
            strokeLinecap="round"
          />

          {/* Front arm (waves or raises cheerfully!) */}
          <g transform={cheering ? 'rotate(-132, 8.6, -21.8)' : 'rotate(-68, 8.6, -21.8)'}>
            <rect x={6.4} y={-22.2} width={4.8} height={9.6} rx={2.4} fill={shirt} stroke={shirtStroke} strokeWidth={0.85} />
            {!isT && (
              <rect x={6.1} y={-15.8} width={5.4} height={2.2} rx={0.9} fill="#E2E8F0" stroke="#475569" strokeWidth={0.5} />
            )}
            <circle cx={8.8} cy={-12.2} r={2.4} fill={skin} stroke={skinStroke} strokeWidth={0.75} />
          </g>

          {/* Rounded chibi head */}
          <ellipse cx={0} cy={-31.8} rx={10.4} ry={9.2} fill={skin} stroke={skinStroke} strokeWidth={0.95} />

          {/* Hair framing cheeks under cap */}
          {isT ? (
            <path
              d="M -9.8 -33.2 C -10 -37 -6 -39.5 0 -39.5 C 6 -39.5 10 -37 9.8 -33.2 C 8.4 -35.8 5.2 -36.5 3 -34.2 C 1 -36.6 -2.4 -36.8 -4.8 -34.2 C -6.8 -36.2 -8.6 -35.6 -9.8 -33.2 Z"
              fill={hair}
            />
          ) : (
            <path
              d="M -10 -32.4 C -10.8 -36.8 -6 -39.8 0 -39.8 C 6 -39.8 10.8 -36.8 10 -32.4 L 9.1 -33.6 C 8.6 -35.8 5.4 -36.8 0 -36.8 C -5.4 -36.8 -8.6 -35.8 -9.1 -33.6 Z"
              fill={hair}
            />
          )}

          {/* Keeper Cap */}
          <path
            d="M -10.6 -36.2 C -10.2 -44.2 -5.4 -46.8 0 -46.8 C 5.4 -46.8 10.2 -44.2 10.6 -36.2 Z"
            fill={capMain}
            stroke={capDark}
            strokeWidth={0.95}
            strokeLinejoin="round"
          />
          {/* Cap crown soft highlight */}
          <path
            d="M -6.2 -42.5 C -3.8 -44.8 0.2 -45.2 3.2 -44.4"
            stroke={capLight}
            strokeWidth={1.6}
            strokeLinecap="round"
            fill="none"
          />
          {/* Cap badge */}
          {isT ? (
            <circle cx={0} cy={-40.8} r={2.2} fill="#FEF3C7" stroke="#92400E" strokeWidth={0.6} />
          ) : (
            <path
              d="M 0 -43.2 L 2.2 -42.2 L 1.8 -39.4 L 0 -38.4 L -1.8 -39.4 L -2.2 -42.2 Z"
              fill="#F59E0B"
              stroke="#92400E"
              strokeWidth={0.6}
            />
          )}
          {/* Brim */}
          <path
            d="M -10.8 -36.4 Q 2 -34.2 13.6 -35.4 Q 13.4 -38.2 7.2 -37.8 Q 0 -37.4 -10.8 -36.4 Z"
            fill={capDark}
          />

          {/* Rosy cheeks */}
          <ellipse cx={-6.4} cy={-29.4} rx={2.2} ry={1.15} fill="#FB7185" opacity={0.48} />
          <ellipse cx={6.4} cy={-29.4} rx={2.2} ry={1.15} fill="#FB7185" opacity={0.48} />

          {/* Expressive eyes with blinking / happy arcs */}
          {happyEyes ? (
            <g stroke="#292524" strokeWidth={1.45} strokeLinecap="round" fill="none">
              <path d="M -5.8 -31.8 Q -3.9 -34 -2 -31.8" />
              <path d="M 2 -31.8 Q 3.9 -34 5.8 -31.8" />
            </g>
          ) : blinking ? (
            <g stroke="#292524" strokeWidth={1.4} strokeLinecap="round" fill="none">
              <path d="M -5.7 -31.9 Q -3.9 -30.5 -2.1 -31.9" />
              <path d="M 2.1 -31.9 Q 3.9 -30.5 5.7 -31.9" />
            </g>
          ) : (
            <g>
              <circle cx={-3.9} cy={-32.1} r={1.8} fill="#1F2430" />
              <circle cx={3.9} cy={-32.1} r={1.8} fill="#1F2430" />
              <circle cx={-4.45} cy={-32.7} r={0.65} fill="#FFFFFF" />
              <circle cx={3.35} cy={-32.7} r={0.65} fill="#FFFFFF" />
            </g>
          )}

          {/* Warm cozy smile */}
          <path
            d={cheering ? 'M -2.6 -28.4 Q 0 -25.4 2.6 -28.4' : 'M -2.3 -28.2 Q 0 -26.4 2.3 -28.2'}
            stroke="#7C4A32"
            strokeWidth={1.25}
            strokeLinecap="round"
            fill={cheering ? '#FDA4AF' : 'none'}
          />
        </g>
      </g>
    </g>
  );
}

function BiomeBackdrop({
  palette,
  width,
  height,
  groundY,
  uid,
  compact = false,
  mini = false,
}: {
  palette: CompanionStylePalette;
  width: number;
  height: number;
  groundY: number;
  uid: string;
  compact?: boolean;
  mini?: boolean;
}) {
  const groundGradId = `${uid}-gnd`;
  const lanternGlowId = `${uid}-lglow`;
  const leftX = mini ? 18 : compact ? 36 : 30;
  const rightX = width - (mini ? 18 : compact ? 36 : 30);
  const leftScale = mini ? 0.54 : compact ? 0.8 : 0.92;
  const rightScale = mini ? 0.56 : compact ? 0.82 : 0.94;

  return (
    <g>
      <defs>
        <linearGradient id={groundGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.groundTop} />
          <stop offset="100%" stopColor={palette.groundBottom} />
        </linearGradient>
        {palette.biome === 'lantern' && (
          <radialGradient id={lanternGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.88" />
            <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        )}
      </defs>

      {/* Soft curved storybook floor mound */}
      <path
        d={`M -4 ${height + 2} L -4 ${groundY - 2} Q ${width * 0.25} ${groundY - 9} ${width * 0.5} ${groundY - 6} Q ${width * 0.78} ${groundY - 10} ${width + 4} ${groundY - 2} L ${width + 4} ${height + 2} Z`}
        fill={`url(#${groundGradId})`}
        stroke={palette.groundRim}
        strokeWidth={1.1}
      />

      {palette.biome === 'igloo' && (
        <g>
          {/* Cozy igloo dome & icy slide ramp on left */}
          <g transform={`translate(${leftX}, ${groundY - 2}) scale(${leftScale})`}>
            {/* Icy slide ramp */}
            {!mini && (
              <>
                <path
                  d="M 18 -12 Q 30 -10 38 1 L 24 1 Q 22 -6 14 -6 Z"
                  fill="#E0F2FE"
                  stroke="#7DD3FC"
                  strokeWidth={1}
                  strokeLinejoin="round"
                />
                <path d="M 21 -9 Q 29 -7 34 -1" stroke="#FFFFFF" strokeWidth={1.1} strokeLinecap="round" fill="none" />
              </>
            )}
            {/* Main igloo dome */}
            <path
              d="M -24 0 A 22 21 0 0 1 20 0 Z"
              fill="#FFFFFF"
              stroke="#93C5FD"
              strokeWidth={1.2}
            />
            {/* Ice block lines */}
            <path
              d="M -20.5 -8 Q -2 -11 16.5 -8 M -15.5 -15 Q -2 -17.5 11.5 -15 M -6 -20 L -6 -15.8 M 4 -15.8 L 4 -9.5 M -12 -9.5 L -12 -2 M 1 -8.6 L 1 -1.5"
              stroke="#BFDBFE"
              strokeWidth={0.9}
              fill="none"
            />
            {/* Arched doorway */}
            <path
              d="M -2 0 C -2 -9.5 12 -9.5 12 0 Z"
              fill="#F1F5F9"
              stroke="#93C5FD"
              strokeWidth={1.1}
            />
            <path
              d="M 0.5 0 C 0.5 -7 9.5 -7 9.5 0 Z"
              fill="#334155"
            />
          </g>

          {/* Cozy tin fish bucket on right */}
          <g transform={`translate(${rightX}, ${groundY - 1}) scale(${rightScale})`}>
            {/* Little silver fish tails peeking up */}
            <path d="M -5 -13 L -9 -19 L -4.5 -17.5 L -2 -20 L -2.5 -13 Z" fill="#CBD5E1" stroke="#64748B" strokeWidth={0.7} />
            <path d="M 2 -13 L 4.5 -20.5 L 6.5 -17.2 L 9.5 -18.8 L 5.5 -13 Z" fill="#E2E8F0" stroke="#64748B" strokeWidth={0.7} />
            {/* Bucket handle */}
            <path d="M -10 -12 Q 0 -22 10 -12" fill="none" stroke="#475569" strokeWidth={1.2} />
            {/* Bucket body */}
            <path
              d="M -10.5 -12.5 L 10.5 -12.5 L 8 0 L -8 0 Z"
              fill="#94A3B8"
              stroke="#475569"
              strokeWidth={1}
              strokeLinejoin="round"
            />
            <line x1={-9.5} y1={-9.2} x2={9.5} y2={-9.2} stroke="#CBD5E1" strokeWidth={1.1} />
            <ellipse cx={0} cy={-12.5} rx={10.5} ry={2.4} fill="#CBD5E1" stroke="#475569" strokeWidth={0.9} />
          </g>

          {/* Tiny snowflake glints */}
          <g fill="#7DD3FC" opacity={0.7}>
            <circle cx={width * 0.24} cy={14} r={1.6} />
            <circle cx={width * 0.77} cy={16} r={1.3} />
            <path
              d={`M ${width * 0.85} 11 L ${width * 0.85} 17 M ${width * 0.85 - 3} 14 L ${width * 0.85 + 3} 14`}
              stroke="#7DD3FC"
              strokeWidth={0.9}
              strokeLinecap="round"
            />
          </g>
        </g>
      )}

      {palette.biome === 'pine' && (
        <g>
          {/* Left evergreen pine sprouts */}
          <g transform={`translate(${leftX - (mini ? 3 : 4)}, ${groundY - 1}) scale(${leftScale})`}>
            <rect x={-2.2} y={-8} width={4.4} height={8} rx={1} fill="#78350F" />
            <path d="M -13 -7 L 0 -24 L 13 -7 Z" fill="#15803D" stroke="#14532D" strokeWidth={0.85} strokeLinejoin="round" />
            <path d="M -10 -15 L 0 -30 L 10 -15 Z" fill="#16A34A" stroke="#14532D" strokeWidth={0.85} strokeLinejoin="round" />
            <path d="M -6.8 -22.5 L 0 -35 L 6.8 -22.5 Z" fill="#22C55E" stroke="#14532D" strokeWidth={0.85} strokeLinejoin="round" />
          </g>
          {!mini && (
            <g transform={`translate(${leftX + 20}, ${groundY - 1}) scale(${compact ? 0.56 : 0.65})`}>
              <rect x={-2} y={-7} width={4} height={7} rx={1} fill="#78350F" />
              <path d="M -10 -6 L 0 -20 L 10 -6 Z" fill="#16A34A" stroke="#14532D" strokeWidth={0.9} strokeLinejoin="round" />
              <path d="M -7 -13.5 L 0 -25 L 7 -13.5 Z" fill="#4ADE80" stroke="#14532D" strokeWidth={0.9} strokeLinejoin="round" />
            </g>
          )}

          {/* Right pine sprout + mossy pebbles */}
          <g transform={`translate(${rightX + (mini ? 3 : 4)}, ${groundY - 1}) scale(${rightScale})`}>
            <rect x={-2.2} y={-8} width={4.4} height={8} rx={1} fill="#78350F" />
            <path d="M -12 -7 L 0 -23 L 12 -7 Z" fill="#15803D" stroke="#14532D" strokeWidth={0.85} strokeLinejoin="round" />
            <path d="M -9 -14.5 L 0 -29 L 9 -14.5 Z" fill="#16A34A" stroke="#14532D" strokeWidth={0.85} strokeLinejoin="round" />
          </g>
          {/* Soft mossy pebbles */}
          {!mini && (
            <g transform={`translate(${rightX - 19}, ${groundY - 1})`}>
              <ellipse cx={0} cy={-2} rx={7} ry={3.8} fill="#9CA3AF" stroke="#6B7280" strokeWidth={0.75} />
              <path d="M -5 -3.5 Q 0 -7 5 -3.5" fill="#86EFAC" />
              <ellipse cx={9} cy={-1} rx={4.2} ry={2.4} fill="#CBD5E1" stroke="#64748B" strokeWidth={0.65} />
            </g>
          )}
          {/* Tiny woodland golden berry dots */}
          <circle cx={leftX + (mini ? 9 : 12)} cy={groundY - 3} r={1.8} fill="#F59E0B" />
          <circle cx={width * 0.25} cy={groundY - 2.5} r={1.5} fill="#86EFAC" />
          <circle cx={width * 0.74} cy={groundY - 3} r={1.5} fill="#F59E0B" />
        </g>
      )}

      {palette.biome === 'lantern' && (
        <g>
          {/* Left wooden lantern post */}
          <g transform={`translate(${leftX - 2}, ${groundY - 1}) scale(${leftScale})`}>
            {/* Soft lantern halo */}
            <circle cx={14} cy={-24} r={18} fill={`url(#${lanternGlowId})`} />
            {/* Post & bracket */}
            <path
              d="M -3 0 L -2.2 -38 L 2.2 -38 L 3 0 Z"
              fill="#78350F"
              stroke="#451A03"
              strokeWidth={0.9}
            />
            <path
              d="M 1 -35 L 15.5 -35 L 15.5 -31.8 L 1 -31.8 Z"
              fill="#78350F"
              stroke="#451A03"
              strokeWidth={0.85}
            />
            <path d="M 1.5 -27 L 8.5 -32" stroke="#451A03" strokeWidth={1.6} strokeLinecap="round" />
            {/* Hanging lantern */}
            <line x1={14} y1={-32} x2={14} y2={-28.5} stroke="#451A03" strokeWidth={1.1} />
            <path d="M 10.5 -28.5 L 17.5 -28.5 L 19 -26.5 L 9 -26.5 Z" fill="#451A03" />
            <rect x={10} y={-26.5} width={8} height={9} rx={2.5} fill="#F59E0B" stroke="#78350F" strokeWidth={0.9} />
            <rect x={11.8} y={-24.8} width={4.4} height={5.6} rx={1.5} fill="#FFFBEB" />
            <path d="M 10 -17.5 L 18 -17.5" stroke="#451A03" strokeWidth={1.4} strokeLinecap="round" />
          </g>

          {/* Right low garden lantern + stepping stone */}
          <g transform={`translate(${rightX}, ${groundY - 1}) scale(${rightScale})`}>
            <circle cx={0} cy={-11} r={12} fill={`url(#${lanternGlowId})`} />
            <rect x={-5.5} y={-4} width={11} height={4} rx={1.5} fill="#78716C" />
            <rect x={-4} y={-14} width={8} height={10} rx={2.2} fill="#F59E0B" stroke="#78350F" strokeWidth={0.85} />
            <rect x={-2.2} y={-12} width={4.4} height={6} rx={1.3} fill="#FFFBEB" />
            <path d="M -6.2 -14 L 0 -18.5 L 6.2 -14 Z" fill="#57534E" stroke="#292524" strokeWidth={0.8} strokeLinejoin="round" />
          </g>

          {/* Tiny golden fireflies */}
          <g>
            <circle cx={width * 0.25} cy={15} r={3.6} fill={`url(#${lanternGlowId})`} />
            <circle cx={width * 0.25} cy={15} r={1.3} fill="#FFFBEB" />
            <circle cx={width * 0.72} cy={13} r={3.8} fill={`url(#${lanternGlowId})`} />
            <circle cx={width * 0.72} cy={13} r={1.4} fill="#FFFBEB" />
            <circle cx={width * 0.82} cy={24} r={3.2} fill={`url(#${lanternGlowId})`} />
            <circle cx={width * 0.82} cy={24} r={1.2} fill="#FDE68A" />
          </g>
        </g>
      )}
    </g>
  );
}

/** Wordless thought bubble showing only a sparkle star & tiny fish icon (no text/spoilers) */
function PeekThoughtBubble({
  x,
  y,
  reducedMotion,
}: {
  x: number;
  y: number;
  reducedMotion: boolean;
}) {
  return (
    <g
      transform={`translate(${x}, ${y})`}
      className={reducedMotion ? undefined : 'ww-comp-bubble'}
      style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
    >
      {/* Trailing thought dots */}
      <circle cx={-10} cy={13} r={1.8} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={0.8} />
      <circle cx={-6} cy={8.5} r={2.6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={0.8} />
      {/* Cloud bubble */}
      <path
        d="M -11 2 C -15 2 -16.5 -4.5 -11.5 -7 C -11 -12 -3.5 -13.5 0 -10 C 4 -13.5 11.5 -11.5 11.5 -6.5 C 16.5 -4 15 2.5 10 2.5 Z"
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth={0.95}
        strokeLinejoin="round"
      />
      {/* Mini sparkle star icon */}
      <path
        d="M -5.5 -7.5 L -4.5 -4.6 L -1.6 -3.6 L -4.5 -2.6 L -5.5 0.2 L -6.5 -2.6 L -9.4 -3.6 L -6.5 -4.6 Z"
        fill="#F59E0B"
      />
      {/* Mini fish icon */}
      <g transform="translate(4.8, -3.5) scale(0.95)">
        <path d="M 3.2 0 L 6.4 -2.3 L 6.4 2.3 Z" fill="#38BDF8" />
        <ellipse cx={0} cy={0} rx={4.2} ry={2.4} fill="#0EA5E9" />
        <circle cx={-2} cy={-0.6} r={0.65} fill="#0F172A" />
      </g>
    </g>
  );
}

/** Tiny silver fish treat flying in an arc on bonus / high combo */
function FishTossArc({
  x,
  y,
  flip = false,
}: {
  x: number;
  y: number;
  flip?: boolean;
}) {
  return (
    <g
      transform={`translate(${x}, ${y})`}
      className="ww-comp-toss"
      style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
    >
      <g transform={`scale(${flip ? -1 : 1}, 1) rotate(-18)`}>
        <path d="M -5.5 0 L -9.5 -3.4 L -9.5 3.4 Z" fill="#CBD5E1" stroke="#475569" strokeWidth={0.8} strokeLinejoin="round" />
        <ellipse cx={0} cy={0} rx={5.8} ry={3.1} fill="#E2E8F0" stroke="#475569" strokeWidth={0.85} />
        <path d="M -2 -1.2 Q 1.5 -2 3.8 -0.8" stroke="#FFFFFF" strokeWidth={0.9} fill="none" strokeLinecap="round" />
        <circle cx={3.2} cy={-0.7} r={0.75} fill="#0F172A" />
      </g>
    </g>
  );
}

/** Small wordless cheer heart/sparkle glint on high combos / victory */
function CheerSparkles({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x}, ${y})`} className="ww-comp-bubble" style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}>
      <path
        d="M 0 -5 L 1.2 -1.4 L 4.8 -0.2 L 1.2 1 L 0 4.6 L -1.2 1 L -4.8 -0.2 L -1.2 -1.4 Z"
        fill="#F59E0B"
      />
      <circle cx={-8} cy={-2} r={1.6} fill="#FB7185" />
      <circle cx={8} cy={-3.5} r={1.4} fill="#38BDF8" />
    </g>
  );
}

export function CompanionStage({
  companionId,
  styleId,
  enabled,
  reducedMotion,
  wordFoundToken,
  combo,
  bonusToken,
  isVictory,
  peekToken,
  compact = false,
}: CompanionStageProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [blinking, setBlinking] = useState(false);
  const [isWordBurst, setIsWordBurst] = useState(false);
  const [isBonusBurst, setIsBonusBurst] = useState(false);
  const [isPeeking, setIsPeeking] = useState(false);

  const prevWordRef = useRef(wordFoundToken);
  const prevBonusRef = useRef(bonusToken);
  const prevPeekRef = useRef(peekToken);

  // Subtle procedural blinking (completely disabled when reducedMotion is true)
  useEffect(() => {
    if (!enabled || companionId === 'none' || reducedMotion) {
      setBlinking(false);
      return;
    }

    let waitTimer: number | null = null;
    let closeTimer: number | null = null;
    let cancelled = false;

    const scheduleNextBlink = () => {
      const delay = 2600 + Math.random() * 2600;
      waitTimer = window.setTimeout(() => {
        if (cancelled) return;
        setBlinking(true);
        closeTimer = window.setTimeout(() => {
          if (cancelled) return;
          setBlinking(false);
          scheduleNextBlink();
        }, 155);
      }, delay);
    };

    scheduleNextBlink();

    return () => {
      cancelled = true;
      if (waitTimer !== null) window.clearTimeout(waitTimer);
      if (closeTimer !== null) window.clearTimeout(closeTimer);
    };
  }, [enabled, companionId, reducedMotion]);

  // Word-found short reaction burst (~1000ms)
  useEffect(() => {
    if (wordFoundToken === prevWordRef.current) return;
    prevWordRef.current = wordFoundToken;
    if (reducedMotion || wordFoundToken <= 0 || !enabled || companionId === 'none') return;

    setIsWordBurst(true);
    const timer = window.setTimeout(() => setIsWordBurst(false), 1050);
    return () => window.clearTimeout(timer);
  }, [wordFoundToken, reducedMotion, enabled, companionId]);

  // Bonus-word short reaction burst (~1150ms)
  useEffect(() => {
    if (bonusToken === prevBonusRef.current) return;
    prevBonusRef.current = bonusToken;
    if (reducedMotion || bonusToken <= 0 || !enabled || companionId === 'none') return;

    setIsBonusBurst(true);
    const timer = window.setTimeout(() => setIsBonusBurst(false), 1150);
    return () => window.clearTimeout(timer);
  }, [bonusToken, reducedMotion, enabled, companionId]);

  // Playful peek burst (~2800ms) with wordless sparkle + fish thought bubble
  useEffect(() => {
    if (peekToken === prevPeekRef.current) return;
    prevPeekRef.current = peekToken;
    if (reducedMotion || peekToken <= 0 || !enabled || companionId === 'none') return;

    setIsPeeking(true);
    const timer = window.setTimeout(() => setIsPeeking(false), 2800);
    return () => window.clearTimeout(timer);
  }, [peekToken, reducedMotion, enabled, companionId]);

  // Clear active transient flags if reducedMotion turns on
  useEffect(() => {
    if (reducedMotion) {
      setIsWordBurst(false);
      setIsBonusBurst(false);
      setIsPeeking(false);
    }
  }, [reducedMotion]);

  if (!enabled || companionId === 'none') {
    return null;
  }

  const palette = getStylePalette(styleId);
  const width = compact ? 340 : 280;
  const height = compact ? 68 : 74;
  const groundY = compact ? 62 : 68;
  const cx = width / 2;

  const isHighCombo = combo >= 2 && (isWordBurst || isBonusBurst);
  const activeCheer = !reducedMotion && (isVictory || isHighCombo || isBonusBurst);
  const activeSlide = !reducedMotion && (isBonusBurst || isVictory);
  const showFishToss = !reducedMotion && (isBonusBurst || isHighCombo || (isVictory && companionId !== 'penguins-duo'));
  const showBubble = !reducedMotion && isPeeking;

  const getPenguinAnim = (isPip: boolean) => {
    if (reducedMotion) return '';
    if (isBonusBurst) return 'ww-comp-slide';
    if (isVictory) return isPip ? 'ww-comp-slide' : 'ww-comp-hop';
    if (isWordBurst) return 'ww-comp-hop';
    if (isPeeking) return isPip ? 'ww-comp-peek' : 'ww-comp-waddle';
    return 'ww-comp-waddle';
  };

  const getKeeperAnim = () => {
    if (reducedMotion) return '';
    if (isVictory || isBonusBurst || (isWordBurst && combo >= 2)) return 'ww-comp-cheer';
    if (isWordBurst) return 'ww-comp-hop';
    if (isPeeking) return 'ww-comp-peek';
    return 'ww-comp-waddle';
  };

  const pipScale = compact ? 1.06 : 1.12;
  const pebbleScale = compact ? 1.02 : 1.08;
  const keeperScale = compact ? 0.96 : 1.02;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden w-full ${
        compact ? 'h-11' : 'h-[72px]'
      }`}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMax meet"
        className="block h-full w-full"
        aria-hidden="true"
      >
        <BiomeBackdrop
          palette={palette}
          width={width}
          height={height}
          groundY={groundY}
          uid={uid}
          compact={compact}
        />

        {/* Roster layout */}
        {companionId === 'penguins-duo' && (
          <g>
            <ChibiPenguin
              variant="pip"
              x={cx - (compact ? 22 : 20)}
              y={groundY}
              scale={pipScale}
              facing={1}
              palette={palette}
              blinking={blinking}
              happyEyes={activeCheer || isWordBurst}
              animClass={getPenguinAnim(true)}
              sliding={activeSlide}
              waving={activeCheer || isPeeking}
            />
            <ChibiPenguin
              variant="pebble"
              x={cx + (compact ? 22 : 20)}
              y={groundY}
              scale={pebbleScale}
              facing={-1}
              palette={palette}
              blinking={blinking}
              happyEyes={activeCheer || isWordBurst}
              animClass={getPenguinAnim(false)}
              animDelayMs={220}
              sliding={!reducedMotion && isBonusBurst}
              waving={activeCheer || isWordBurst}
            />
            {showFishToss && <FishTossArc x={cx} y={groundY - 40} />}
            {activeCheer && <CheerSparkles x={cx} y={groundY - 48} />}
            {showBubble && (
              <PeekThoughtBubble x={cx + 26} y={compact ? groundY - 45 : groundY - 50} reducedMotion={reducedMotion} />
            )}
          </g>
        )}

        {companionId === 'zookeeper-t' && (
          <g>
            <ChibiZookeeper
              variant="t"
              x={cx}
              y={groundY}
              scale={keeperScale}
              facing={1}
              palette={palette}
              blinking={blinking}
              happyEyes={activeCheer || isWordBurst}
              animClass={getKeeperAnim()}
              cheering={activeCheer || isWordBurst || isPeeking}
            />
            {showFishToss && <FishTossArc x={cx + 20} y={groundY - 38} />}
            {activeCheer && <CheerSparkles x={cx - 18} y={groundY - 48} />}
            {showBubble && (
              <PeekThoughtBubble x={cx + 28} y={compact ? groundY - 45 : groundY - 50} reducedMotion={reducedMotion} />
            )}
          </g>
        )}

        {companionId === 'zookeeper-e' && (
          <g>
            <ChibiZookeeper
              variant="e"
              x={cx}
              y={groundY}
              scale={keeperScale}
              facing={-1}
              palette={palette}
              blinking={blinking}
              happyEyes={activeCheer || isWordBurst}
              animClass={getKeeperAnim()}
              cheering={activeCheer || isWordBurst || isPeeking}
            />
            {showFishToss && <FishTossArc x={cx - 20} y={groundY - 38} flip />}
            {activeCheer && <CheerSparkles x={cx + 18} y={groundY - 48} />}
            {showBubble && (
              <PeekThoughtBubble x={cx + 28} y={compact ? groundY - 45 : groundY - 50} reducedMotion={reducedMotion} />
            )}
          </g>
        )}

        {companionId === 't-and-e-couple' && (
          <g>
            <ChibiZookeeper
              variant="t"
              x={cx - (compact ? 22 : 20)}
              y={groundY}
              scale={keeperScale * 0.96}
              facing={1}
              palette={palette}
              blinking={blinking}
              happyEyes={activeCheer || isWordBurst}
              animClass={getKeeperAnim()}
              cheering={activeCheer || isWordBurst}
            />
            <ChibiZookeeper
              variant="e"
              x={cx + (compact ? 22 : 20)}
              y={groundY}
              scale={keeperScale * 0.96}
              facing={-1}
              palette={palette}
              blinking={blinking}
              happyEyes={activeCheer || isWordBurst}
              animClass={getKeeperAnim()}
              animDelayMs={160}
              cheering={activeCheer || isWordBurst || isPeeking}
            />
            {showFishToss && <FishTossArc x={cx} y={groundY - 42} />}
            {activeCheer && <CheerSparkles x={cx} y={groundY - 50} />}
            {showBubble && (
              <PeekThoughtBubble x={cx + 38} y={compact ? groundY - 45 : groundY - 49} reducedMotion={reducedMotion} />
            )}
          </g>
        )}

        {companionId === 'full-crew' && (
          <g>
            <ChibiZookeeper
              variant="t"
              x={cx - (compact ? 52 : 44)}
              y={groundY}
              scale={keeperScale * 0.92}
              facing={1}
              palette={palette}
              blinking={blinking}
              happyEyes={activeCheer || isWordBurst}
              animClass={getKeeperAnim()}
              cheering={activeCheer || isWordBurst}
            />
            <ChibiZookeeper
              variant="e"
              x={cx + (compact ? 52 : 44)}
              y={groundY}
              scale={keeperScale * 0.92}
              facing={-1}
              palette={palette}
              blinking={blinking}
              happyEyes={activeCheer || isWordBurst}
              animClass={getKeeperAnim()}
              animDelayMs={140}
              cheering={activeCheer || isWordBurst}
            />
            <ChibiPenguin
              variant="pip"
              x={cx - (compact ? 17 : 15)}
              y={groundY}
              scale={pipScale * 0.92}
              facing={1}
              palette={palette}
              blinking={blinking}
              happyEyes={activeCheer || isWordBurst}
              animClass={getPenguinAnim(true)}
              animDelayMs={90}
              sliding={activeSlide}
              waving={activeCheer || isPeeking}
            />
            <ChibiPenguin
              variant="pebble"
              x={cx + (compact ? 17 : 15)}
              y={groundY}
              scale={pebbleScale * 0.92}
              facing={-1}
              palette={palette}
              blinking={blinking}
              happyEyes={activeCheer || isWordBurst}
              animClass={getPenguinAnim(false)}
              animDelayMs={240}
              sliding={!reducedMotion && isBonusBurst}
              waving={activeCheer || isWordBurst}
            />
            {showFishToss && <FishTossArc x={cx - 12} y={groundY - 40} />}
            {activeCheer && <CheerSparkles x={cx} y={groundY - 50} />}
            {showBubble && (
              <PeekThoughtBubble x={cx + 22} y={compact ? groundY - 44 : groundY - 48} reducedMotion={reducedMotion} />
            )}
          </g>
        )}
      </svg>
    </div>
  );
}

/** Compact static inline SVG preview for Coin Shop cards */
export function CompanionMiniPreview({
  companionId,
  styleId,
}: {
  companionId: CompanionId;
  styleId: CompanionStyleId;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const palette = getStylePalette(styleId);
  const bgId = `${uid}-mini-bg`;
  const width = 120;
  const height = 64;
  const groundY = 58;
  const cx = width / 2;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      className="block h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.cardBgTop} />
          <stop offset="100%" stopColor={palette.cardBgBottom} />
        </linearGradient>
      </defs>

      <rect x={0} y={0} width={width} height={height} rx={10} fill={`url(#${bgId})`} />

      <BiomeBackdrop
        palette={palette}
        width={width}
        height={height}
        groundY={groundY}
        uid={`${uid}-m`}
        mini
      />

      {companionId === 'none' && (
        <g transform={`translate(${cx}, ${groundY - 22})`} opacity={0.75}>
          <path
            d="M 4 -8 A 8 8 0 1 0 9 5 A 6.2 6.2 0 1 1 4 -8 Z"
            fill={palette.accentSpark}
          />
          <circle cx={-10} cy={-4} r={1.6} fill={palette.scarfPrimary} />
          <circle cx={11} cy={-9} r={1.2} fill={palette.accentSpark} />
        </g>
      )}

      {companionId === 'penguins-duo' && (
        <g>
          <ChibiPenguin
            variant="pip"
            x={cx - 15}
            y={groundY}
            scale={0.9}
            facing={1}
            palette={palette}
            blinking={false}
            happyEyes={false}
            waving
          />
          <ChibiPenguin
            variant="pebble"
            x={cx + 15}
            y={groundY}
            scale={0.86}
            facing={-1}
            palette={palette}
            blinking={false}
            happyEyes={false}
          />
        </g>
      )}

      {companionId === 'zookeeper-t' && (
        <ChibiZookeeper
          variant="t"
          x={cx}
          y={groundY}
          scale={0.88}
          facing={1}
          palette={palette}
          blinking={false}
          happyEyes={false}
          cheering
        />
      )}

      {companionId === 'zookeeper-e' && (
        <ChibiZookeeper
          variant="e"
          x={cx}
          y={groundY}
          scale={0.88}
          facing={-1}
          palette={palette}
          blinking={false}
          happyEyes={false}
          cheering
        />
      )}

      {companionId === 't-and-e-couple' && (
        <g>
          <ChibiZookeeper
            variant="t"
            x={cx - 15}
            y={groundY}
            scale={0.8}
            facing={1}
            palette={palette}
            blinking={false}
            happyEyes={false}
          />
          <ChibiZookeeper
            variant="e"
            x={cx + 15}
            y={groundY}
            scale={0.8}
            facing={-1}
            palette={palette}
            blinking={false}
            happyEyes={false}
          />
        </g>
      )}

      {companionId === 'full-crew' && (
        <g>
          <ChibiZookeeper
            variant="t"
            x={cx - 32}
            y={groundY}
            scale={0.72}
            facing={1}
            palette={palette}
            blinking={false}
            happyEyes={false}
          />
          <ChibiZookeeper
            variant="e"
            x={cx + 32}
            y={groundY}
            scale={0.72}
            facing={-1}
            palette={palette}
            blinking={false}
            happyEyes={false}
          />
          <ChibiPenguin
            variant="pip"
            x={cx - 11}
            y={groundY}
            scale={0.72}
            facing={1}
            palette={palette}
            blinking={false}
            happyEyes={false}
            waving
          />
          <ChibiPenguin
            variant="pebble"
            x={cx + 11}
            y={groundY}
            scale={0.7}
            facing={-1}
            palette={palette}
            blinking={false}
            happyEyes={false}
          />
        </g>
      )}
    </svg>
  );
}
