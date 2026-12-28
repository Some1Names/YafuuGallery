// The capsule machine, drawn in the site's own ink and paper colours so it
// follows the theme. Decoration only: whatever wraps it carries the label.

// [x, y, tilt in degrees, colour of the top half]
const CAPSULES: [number, number, number, string][] = [
  [62, 160, -20, "fill-danger"],
  [97, 171, 35, "fill-fg"],
  [133, 172, -40, "fill-fg-muted"],
  [170, 163, 15, "fill-danger"],
  [46, 128, 50, "fill-fg-muted"],
  [80, 135, -10, "fill-warning"],
  [116, 139, 20, "fill-danger"],
  [152, 134, -30, "fill-fg"],
  [190, 130, 60, "fill-fg-muted"],
  [62, 102, 10, "fill-fg"],
  [99, 105, -50, "fill-fg-muted"],
  [135, 104, 40, "fill-danger"],
  [171, 100, -15, "fill-fg"],
];

export type MachineMotion = "still" | "turning" | "falling";

export default function MachineArt({ motion = "still", gold = false, className = "" }: {
  motion?: MachineMotion;
  // the capsule on its way out
  gold?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 240 344" aria-hidden="true" className={className}>
      {/* lid */}
      <rect x="84" y="4" width="72" height="16" rx="6" className="fill-fg" />
      {/* globe */}
      <circle cx="118" cy="106" r="94" className="fill-surface stroke-fg" strokeWidth="5" />
      <g className={motion === "turning" ? "capsule-jiggle" : ""}>
        {CAPSULES.map(([x, y, tilt, colour]) => (
          <Capsule key={`${x}-${y}`} x={x} y={y} tilt={tilt} colour={colour} />
        ))}
      </g>
      {/* glass shine */}
      <path d="M48 84 A74 74 0 0 1 88 42" fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-fg opacity-25" />

      {/* body */}
      <path d="M48 186 H188 L202 326 H34 Z" strokeWidth="5" strokeLinejoin="round" className="fill-fg stroke-fg" />
      <rect x="22" y="322" width="192" height="18" rx="6" className="fill-fg" />
      {/* crank */}
      <circle cx="118" cy="228" r="28" className="fill-bg" />
      <g className={motion === "turning" ? "capsule-crank" : "capsule-crank-rest"}>
        <circle cx="118" cy="228" r="20" className="fill-danger" />
        <rect x="93" y="222" width="50" height="12" rx="6" className="fill-fg" />
      </g>
      {/* chute */}
      <rect x="82" y="270" width="72" height="46" rx="10" className="fill-bg" />
      {motion === "falling" && (
        <g className="capsule-fall">
          <Capsule x={118} y={296} tilt={-15} colour={gold ? "fill-warning" : "fill-danger"} />
        </g>
      )}
    </svg>
  );
}

function Capsule({ x, y, tilt, colour }: { x: number; y: number; tilt: number; colour: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <circle r="17" className="fill-surface-hover stroke-bg" strokeWidth="2" />
      <path d="M-17 0 A17 17 0 0 1 17 0 Z" className={`${colour} stroke-bg`} strokeWidth="2" />
    </g>
  );
}
