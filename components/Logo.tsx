/** SteadyHome mark: two footprints heel to toe on a level line, the tandem stand. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" fill="#fff" stroke="#15171a" strokeWidth="2" />
      <ellipse cx="16" cy="21.5" rx="3.6" ry="5.5" fill="#1f4fa3" />
      <ellipse cx="16" cy="9.5" rx="3.6" ry="5.5" fill="#1f4fa3" />
      <path d="M6 28h20" stroke="#a84300" strokeWidth="2.5" />
    </svg>
  );
}
