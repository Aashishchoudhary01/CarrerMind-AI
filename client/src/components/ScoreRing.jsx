export const scoreTone = (score) => {
    if (score >= 75) return { stroke: 'stroke-green-600', text: 'text-green-700', bar: 'bg-green-600', badge: 'badge-success', label: 'Strong' };
    if (score >= 50) return { stroke: 'stroke-amber-500', text: 'text-amber-700', bar: 'bg-amber-500', badge: 'badge-warning', label: 'Needs work' };
    return { stroke: 'stroke-red-500', text: 'text-red-700', bar: 'bg-red-500', badge: 'badge-danger', label: 'Weak' };
};

const ScoreRing = ({ score, size = 120, stroke = 10, label = 'Resume score', mode = 'mount', delay = 0, showMax = true }) => {
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - Math.min(100, Math.max(0, score)) / 100);
    const tone = scoreTone(score);

    return (
        <div
            className="relative inline-flex shrink-0 items-center justify-center"
            style={{ width: size, height: size }}
            role="img"
            aria-label={`${label}: ${score} out of 100`}
        >
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-gray-200" />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={offset}
                    className={`${tone.stroke} ${mode === 'reveal' ? 'ring-reveal' : 'ring-mount'}`}
                    style={{ '--ring-circ': circ, '--anim-delay': `${delay}ms` }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-semibold tabular-nums tracking-tight text-gray-900" style={size < 90 ? { fontSize: size / 3.2 } : undefined}>
                    {score}
                </span>
                {showMax && size >= 90 && <span className="text-xs text-gray-500">/ 100</span>}
            </div>
        </div>
    );
};

export default ScoreRing;
