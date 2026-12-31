/** 🧪 Where a call's syllables landed against the music (2026-12-30): a line for each beat, the last of them the one the dancers stepped off on. */
const [WIDE, HIGH, LEAST, MOST] = [22, 26, 4, 10];

export function BeatStrip({ said }: { readonly said: readonly number[] }) {
  const long = Math.min(MOST, Math.max(LEAST, Math.ceil(-Math.min(0, ...said)) + 1));
  const x = (beat: number) => (beat + long) * WIDE + 4;
  const shown = said.filter((b) => b >= -long && b <= 0);
  const on = shown.filter((b) => Math.abs(b - Math.round(b)) <= 0.18).length;
  return (
    <svg className="beat-strip" role="img" aria-label={`${String(on)} of ${String(shown.length)} syllables on a beat`} width={long * WIDE + 8} height={HIGH} viewBox={`0 0 ${String(long * WIDE + 8)} ${String(HIGH)}`}>
      {Array.from({ length: long + 1 }, (_, i) => <line key={i} className={i === long ? "is-step" : undefined} x1={x(i - long)} x2={x(i - long)} y1={i === long ? 0 : 8} y2={HIGH} />)}
      {shown.map((b, i) => <circle key={i} cx={x(b)} cy={HIGH / 2 + 4} r={4.5} />)}
    </svg>
  );
}
