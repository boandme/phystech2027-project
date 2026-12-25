/** Footprint diagrams for the four balance positions (top view). */
function Foot({ x, y, r = 0, fill }: { x: number; y: number; r?: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <ellipse cx="0" cy="0" rx="11" ry="24" fill={fill} />
      <ellipse cx="0" cy="-30" rx="10" ry="6" fill={fill} />
    </g>
  );
}
export function Feet({ stage }: { stage: number }) {
  const A = "#1f4fa3", B = "#7f9fd6";
  const layouts = [
    [<Foot key="a" x={48} y={70} fill={A} />, <Foot key="b" x={74} y={70} fill={B} />],
    [<Foot key="a" x={52} y={84} fill={A} />, <Foot key="b" x={72} y={56} fill={B} />],
    [<Foot key="a" x={60} y={100} fill={A} />, <Foot key="b" x={60} y={40} fill={B} />],
    [<Foot key="a" x={60} y={70} fill={A} />],
  ];
  return (
    <svg viewBox="0 0 120 140" width="120" height="140" role="img" aria-label={["Feet side by side", "Instep of one foot touching the big toe of the other", "One foot directly in front of the other, heel to toe", "Standing on one foot"][stage]} className="shrink-0 border-2 border-rule bg-sheet">
      {layouts[stage]}
    </svg>
  );
}
