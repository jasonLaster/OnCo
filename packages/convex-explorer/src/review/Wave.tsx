// Project a grid onto a twisted surface. Horizontal strands stay continuous as the dots fan out.
const strands = Array.from({ length: 38 }, (_, i) => {
  const v = i / 37;
  const points = Array.from({ length: 61 }, (_, j) => {
    const u = j / 60;
    const x = Math.round(610 * u + 70 * (v - 0.5) * Math.sin(6 * u));
    const y = Math.round(
      155 + (v - 0.5) * (96 + 130 * u) + Math.sin(u * 7 - 2.4 * v + 0.35) * (28 + 44 * u) - u * 24,
    );
    return { x, y, r: 0.55 + 1.45 * Math.pow(Math.sin(3.3 * u + 1.8 * v), 4) };
  });
  return { i, points, curve: points.map((p) => p.x + "," + p.y).join(" ") };
});
export function Wave() {
  return (
    <svg className="wave" aria-hidden="true" viewBox="0 0 610 315" fill="currentColor">
      {strands.map(({ i, points, curve }) => (
        <g key={i}>
          <polyline
            points={curve}
            fill="none"
            stroke="currentColor"
            opacity={i % 4 === 0 ? 0.38 : 0.13}
            strokeWidth=".7"
          />
          {points.map(({ x, y, r }, j) => (
            <circle key={j} cx={x} cy={y} r={i % 3 === 0 ? r : r * 0.66} />
          ))}
        </g>
      ))}
    </svg>
  );
}
