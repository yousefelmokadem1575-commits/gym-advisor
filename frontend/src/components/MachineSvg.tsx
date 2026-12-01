// Stylised equipment illustration (vector). Replace with licensed photos by adding <img> in ExerciseStudio if you have them.
const S = "#E8232A", G = "#3b3f50", W = "#e5e7eb";

export default function MachineSvg({ kind, slug }: { kind: string; slug: string }) {
  const body = (() => {
    if (slug === "cable-crossover" || kind === "cable")
      return (<g><rect x="30" y="20" width="12" height="150" rx="4" fill={G} /><rect x="178" y="20" width="12" height="150" rx="4" fill={G} /><rect x="30" y="14" width="160" height="10" rx="4" fill={G} />
        <circle cx="36" cy="40" r="8" fill={S} /><circle cx="184" cy="40" r="8" fill={S} /><path d="M36 48 Q60 120 110 128 M184 48 Q160 120 110 128" stroke={W} strokeWidth="2" fill="none" /><rect x="102" y="122" width="16" height="12" rx="3" fill={S} />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="14" y={80 + i * 16} width="10" height="12" rx="2" fill={i < 2 ? S : G} />)}</g>);
    if (kind === "barbell" || slug.includes("bench"))
      return (<g><rect x="20" y="52" width="180" height="6" rx="3" fill={W} /><rect x="30" y="34" width="10" height="42" rx="3" fill={S} /><rect x="180" y="34" width="10" height="42" rx="3" fill={S} /><rect x="44" y="40" width="8" height="30" rx="3" fill={G} /><rect x="168" y="40" width="8" height="30" rx="3" fill={G} />
        <rect x="70" y="120" width="80" height="14" rx="6" fill={G} /><rect x="104" y="134" width="12" height="46" fill={G} /><rect x="70" y="90" width="12" height="30" fill={G} /><rect x="138" y="90" width="12" height="30" fill={G} /></g>);
    if (kind === "dumbbell")
      return (<g><rect x="70" y="95" width="80" height="10" rx="4" fill={W} /><rect x="52" y="78" width="18" height="44" rx="5" fill={S} /><rect x="150" y="78" width="18" height="44" rx="5" fill={S} /><rect x="40" y="86" width="12" height="28" rx="4" fill={G} /><rect x="168" y="86" width="12" height="28" rx="4" fill={G} /></g>);
    if (kind === "smith")
      return (<g><rect x="50" y="10" width="8" height="170" fill={G} /><rect x="162" y="10" width="8" height="170" fill={G} /><rect x="40" y="70" width="140" height="7" rx="3" fill={S} /><rect x="60" y="130" width="100" height="14" rx="6" fill={G} transform="rotate(-18 110 137)" /><rect x="100" y="150" width="12" height="30" fill={G} /></g>);
    return (<g><rect x="136" y="30" width="48" height="130" rx="6" fill={G} />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="142" y={38 + i * 18} width="36" height="12" rx="2" fill={i < 3 ? S : "#555a6e"} />)}
      <rect x="50" y="105" width="70" height="16" rx="7" fill={W} opacity="0.85" /><rect x="40" y="48" width="14" height="70" rx="6" fill={W} opacity="0.85" /><rect x="60" y="121" width="12" height="46" fill={G} /><rect x="38" y="165" width="130" height="10" rx="4" fill={G} /><path d="M54 52 L134 40" stroke={S} strokeWidth="3" /></g>);
  })();
  return <svg viewBox="0 0 220 190" className="h-full w-full">{body}</svg>;
}
