// Small hand-drawn SVG charts. Server components: no client JavaScript.

export function CalorieBars({ days, target }: { days: { day: string; kcal: number; protein: number }[]; target: number }) {
  const W = 560, H = 180, pad = 24, max = Math.max(target * 1.2, ...days.map((d) => d.kcal));
  const bw = (W - pad * 2) / Math.max(1, days.length);
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Calories per day">
      <line x1={pad} x2={W - pad} y1={y(target)} y2={y(target)} stroke="#D6AD60" strokeDasharray="4 4" strokeWidth={1.5} />
      <text x={W - pad} y={y(target) - 5} textAnchor="end" fontSize={11} fill="#8A6420">target {target}</text>
      {days.map((d, i) => {
        const h = H - pad - y(d.kcal);
        const over = d.kcal > target;
        return (
          <g key={d.day}>
            <rect x={pad + i * bw + bw * 0.18} y={y(d.kcal)} width={bw * 0.64} height={Math.max(0, h)} rx={3} fill={over ? "#D6AD60" : "#3F8064"} />
            <text x={pad + i * bw + bw / 2} y={H - 6} textAnchor="middle" fontSize={10} fill="#5E6E64">{d.day.slice(8)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function WeightLine({ points }: { points: { day: string; kg: number }[] }) {
  if (points.length < 2) return <p className="text-sm text-ink-muted">Log your weight twice to see a trend.</p>;
  const W = 560, H = 160, pad = 28;
  const min = Math.min(...points.map((p) => p.kg)) - 0.5, max = Math.max(...points.map((p) => p.kg)) + 0.5;
  const x = (i: number) => pad + (i / (points.length - 1)) * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - min) / (max - min)) * (H - pad * 2);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.kg).toFixed(1)}`).join(" ");
  const last = points[points.length - 1], first = points[0];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Weight trend">
      <path d={`${d} L${x(points.length - 1)},${H - pad} L${x(0)},${H - pad} Z`} fill="#3F8064" opacity={0.08} />
      <path d={d} fill="none" stroke="#3F8064" strokeWidth={2.5} strokeLinejoin="round" />
      {points.map((p, i) => <circle key={p.day} cx={x(i)} cy={y(p.kg)} r={i === points.length - 1 ? 5 : 3} fill={i === points.length - 1 ? "#D6AD60" : "#3F8064"} />)}
      <text x={x(0)} y={y(first.kg) - 9} fontSize={11} fill="#5E6E64">{first.kg} kg</text>
      <text x={x(points.length - 1)} y={y(last.kg) - 10} textAnchor="end" fontSize={12} fontWeight={700} fill="#164B35">{last.kg} kg</text>
    </svg>
  );
}

export function Ring({ value, target, label, color = "#3F8064" }: { value: number; target: number; label: string; color?: string }) {
  const r = 42, C = 2 * Math.PI * r, pct = Math.min(1, value / Math.max(1, target));
  return (
    <svg viewBox="0 0 110 110" className="h-28 w-28" role="img" aria-label={`${label}: ${value} of ${target}`}>
      <circle cx={55} cy={55} r={r} fill="none" stroke="#E6EFE9" strokeWidth={10} />
      <circle cx={55} cy={55} r={r} fill="none" stroke={color} strokeWidth={10} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 55 55)" />
      <text x={55} y={53} textAnchor="middle" fontSize={19} fontWeight={700} fill="#164B35">{Math.round(value)}</text>
      <text x={55} y={70} textAnchor="middle" fontSize={10} fill="#5E6E64">of {target} {label}</text>
    </svg>
  );
}
