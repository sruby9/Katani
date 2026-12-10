import { useEffect, useState } from 'react';

const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

export function Die({ value, size = 40 }: { value: number; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-12 -12 24 24" className="die" aria-label={String(value)}>
      <rect x={-11} y={-11} width={22} height={22} rx={5} fill="#fff" stroke="#3a2f20" strokeWidth={1.2} />
      {PIPS[value].map(([x, y], i) => (
        <circle key={i} cx={x * 5.5} cy={y * 5.5} r={2.2} fill="#2b2418" />
      ))}
    </svg>
  );
}

/** Animace hodu (do 1 s): kostky se točí, pak ukážou výsledek a zavolají onDone. */
export function RollingDice({ dice, rolling }: { dice: [number, number]; rolling: boolean }) {
  const [faces, setFaces] = useState<[number, number]>(dice);
  useEffect(() => {
    if (!rolling) {
      setFaces(dice);
      return;
    }
    const id = setInterval(() => {
      setFaces([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]);
    }, 70);
    return () => clearInterval(id);
  }, [rolling, dice]);
  return (
    <span className={`dice ${rolling ? 'rolling' : ''}`}>
      <Die value={faces[0]} />
      <Die value={faces[1]} />
    </span>
  );
}
