/** SteadyHome logo: a figure standing steady on a level line, inside a house outline. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#24694a" />
      <path d="M8 19 L20 9 L32 19" fill="none" stroke="#cfe8da" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="17" r="2.6" fill="#fff" />
      <path d="M20 20 V27 M16 23 H24 M20 27 L17.5 32 M20 27 L22.5 32" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M10 33 H30" stroke="#e07a1f" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
