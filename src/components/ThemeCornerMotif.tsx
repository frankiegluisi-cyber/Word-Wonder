interface ThemeCornerMotifProps {
  levelId: number;
  color: string;
}

/**
 * Refined storybook corner filigree matched dynamically to each stage's world.
 * Strictly pointer-events-none and ultra-light so grid letters remain 100% legible.
 */
export function ThemeCornerMotif({ levelId, color }: ThemeCornerMotifProps) {
  const getVariant = () => {
    if (levelId === 3 || levelId === 2 || levelId === 10 || levelId === 19 || levelId === 24 || levelId === 32 || levelId === 35 || levelId === 37) return 'swirl';
    if (levelId === 1 || levelId === 6 || levelId === 12 || levelId === 13 || levelId === 25 || levelId === 27 || levelId === 31 || levelId === 34) return 'leaf';
    if (levelId === 4 || levelId === 8 || levelId === 18 || levelId === 20 || levelId === 29 || levelId === 36 || levelId === 39 || levelId === 40) return 'stars';
    if (levelId === 5 || levelId === 15 || levelId === 17 || levelId === 23 || levelId === 33 || levelId === 38) return 'wave';
    return 'spark';
  };

  const variant = getVariant();

  const renderSvg = (flip = false) => (
    <svg
      width="52"
      height="52"
      viewBox="0 0 52 52"
      fill="none"
      aria-hidden="true"
      className={flip ? 'rotate-180' : ''}
      style={{ color, opacity: 0.24 }}
    >
      {/* Delicate corner bracket */}
      <path
        d="M5 18V7C5 5.9 5.9 5 7 5H18"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      {variant === 'swirl' && (
        <>
          <path
            d="M10 25C10 15.5 16.5 9.5 25 9.5C30 9.5 34 13 34 17.5C34 22 29.5 24.5 25 24.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="17" cy="17" r="2.2" fill="currentColor" />
          <circle cx="38" cy="11" r="1.8" fill="currentColor" />
          <circle cx="11" cy="34" r="1.5" fill="currentColor" />
        </>
      )}
      {variant === 'leaf' && (
        <>
          <path
            d="M9 32C10 18 19 10 33 9C32 23 24 31 9 32Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M9 32L24 17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="37" cy="14" r="1.8" fill="currentColor" />
          <circle cx="15" cy="38" r="1.4" fill="currentColor" />
        </>
      )}
      {variant === 'stars' && (
        <>
          <path
            d="M16 8L17.8 14.2L24 16L17.8 17.8L16 24L14.2 17.8L8 16L14.2 14.2L16 8Z"
            fill="currentColor"
          />
          <path
            d="M31 10L31.9 12.6L34.5 13.5L31.9 14.4L31 17L30.1 14.4L27.5 13.5L30.1 12.6L31 10Z"
            fill="currentColor"
          />
          <circle cx="11" cy="31" r="1.8" fill="currentColor" />
        </>
      )}
      {variant === 'wave' && (
        <>
          <path
            d="M8 18C13 13 18 13 23 18C28 23 33 23 38 18"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M8 27C13 22 18 22 23 27"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle cx="29" cy="11" r="1.8" fill="currentColor" />
        </>
      )}
      {variant === 'spark' && (
        <>
          <circle cx="16" cy="16" r="4.5" stroke="currentColor" strokeWidth="2" />
          <circle cx="29" cy="11" r="2.2" fill="currentColor" />
          <circle cx="11" cy="29" r="2.2" fill="currentColor" />
          <circle cx="23" cy="23" r="1.4" fill="currentColor" />
        </>
      )}
    </svg>
  );

  return (
    <>
      <div className="pointer-events-none absolute left-1.5 top-1.5 z-0">{renderSvg(false)}</div>
      <div className="pointer-events-none absolute bottom-1.5 right-1.5 z-0">{renderSvg(true)}</div>
    </>
  );
}
