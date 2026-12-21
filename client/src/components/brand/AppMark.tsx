interface AppMarkProps {
  size?: number;
  className?: string;
}

/**
 * ecoRide's monoline mark (critique F33): a bike drawn with the same 24-unit
 * grid, round caps and stroke weight as the lucide icons used across the app,
 * with a leaf for the rider's head. Decorative: the wordmark next to it names the app.
 */
export function AppMark({ size = 48, className }: AppMarkProps) {
  return (
    <svg
      data-testid="app-mark"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <circle cx="18.5" cy="17.5" r="3.5" />
      <circle cx="5.5" cy="17.5" r="3.5" />
      <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
      <path d="M14 6.5c0-2.5 1.75-4 4.5-4 0 2.75-1.75 4-4.5 4Z" />
      <path d="M14 6.5 16.5 4" />
    </svg>
  );
}
