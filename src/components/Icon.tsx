/**
 * Monochrome 1.5px-stroke inline SVG icons for UI chrome (M-501 bans emoji and dingbat glyphs in chrome).
 * Icons inherit currentColor, so they follow the active theme with no hardcoded color.
 */
export type IconName = 'sun' | 'moon' | 'guide' | 'external' | 'check' | 'cross' | 'play' | 'chevron-right' | 'chevron-down' | 'close' | 'arrow-left';

const PATHS: Record<IconName, string[]> = {
  sun: ['M12 4V2.5', 'M12 21.5V20', 'M4 12H2.5', 'M21.5 12H20', 'M6.3 6.3 5.2 5.2', 'M18.8 18.8l-1.1-1.1', 'M6.3 17.7l-1.1 1.1', 'M18.8 5.2l-1.1 1.1', 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z'],
  moon: ['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z'],
  guide: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M9.6 9.2a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6', 'M12 17h.01'],
  external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  cross: ['M6.5 6.5l11 11', 'M17.5 6.5l-11 11'],
  play: ['M8 5.5v13l10-6.5-10-6.5Z'],
  'chevron-right': ['M9.5 6l6 6-6 6'],
  'chevron-down': ['M6 9.5l6 6 6-6'],
  close: ['M6.5 6.5l11 11', 'M17.5 6.5l-11 11'],
  'arrow-left': ['M19 12H5', 'M11 6l-6 6 6 6'],
};

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      className={`icon-svg icon-${name}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {(PATHS[name] ?? []).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** A status badge line with a check or cross icon in place of a dingbat glyph. */
export function StatusMark({ ok }: { ok: boolean }) {
  return <Icon name={ok ? 'check' : 'cross'} size={14} />;
}
