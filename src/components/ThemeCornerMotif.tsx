interface ThemeCornerMotifProps {
  levelId: number;
  color: string;
}

/**
 * Subtle storybook corner watermark motif matched dynamically to each stage's world
 * (frosting swirls for Bakery, botanical leaves for Nature/Garden, stars for Space/Twilight,
 * waves for Beach/Coral Reef, etc.). Strictly pointer-events-none and ultra-light.
 */
export function ThemeCornerMotif({ levelId, color }: ThemeCornerMotifProps) {
  const getVariant = () => {
    if (levelId === 3 || levelId === 2 || levelId === 10 || levelId === 19) return 'swirl';
    if (levelId === 1 || levelId === 6 || levelId === 12 || levelId === 13) return 'leaf';
    if (levelId === 4 || levelId === 8 || levelId === 18 || levelId === 20) return 'stars';
    if (levelId === 5 || levelId === 15 || levelId === 17) return 'wave';
    return 'spark';
  };

  const variant = getVariant();

  const renderSvg = (flip = false) => (
    <svg
      width="44"
      height="44"
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className={flip ? 'rotate-180' : ''}
      style={{ color, opacity: 0.22 }}
    >
      {variant === 'swirl' && (
        <>
          <path
            d="M8 22C8 14 14 8 22 8C26 8 30 11 30 15C30 19 26 21 22 21"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="14" cy="14" r="2.2" fill="currentColor" />
          <circle cx="34" cy="10" r="1.8" fill="currentColor" />
        </>
      )}
      {variant === 'leaf' && (
        <>
          <path
            d="M7 28C8 15 16 8 29 7C28 20 21 27 7 28Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M7 28L20 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {variant === 'stars' && (
        <>
          <path
            d="M14 6L15.6 11.4L21 13L15.6 14.6L14 20L12.4 14.6L7 13L12.4 11.4L14 6Z"
            fill="currentColor"
          />
          <circle cx="27" cy="10" r="2" fill="currentColor" />
          <circle cx="9" cy="26" r="1.6" fill="currentColor" />
        </>
      )}
      {variant === 'wave' && (
        <>
          <path
            d="M6 16C11 11 16 11 21 16C26 21 31 21 36 16"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M6 25C11 20 16 20 21 25"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
      {variant === 'spark' && (
        <>
          <circle cx="13" cy="13" r="4" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="26" cy="10" r="2" fill="currentColor" />
          <circle cx="10" cy="26" r="2" fill="currentColor" />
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
