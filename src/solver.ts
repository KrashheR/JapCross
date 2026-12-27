import { lines, type Cell } from "./engine.ts";

// Enumerate placements consistent with known marks. A bit represents a filled cell.
export function candidates(line: Cell[], clues: number[]) {
  const result: number[] = [];
  const need = clues.reduce((a, b) => a + b + 1, 0);
  function place(start: number, k: number, left: number, mask: number) {
    if (k === clues.length) {
      if (!line.includes(1, start)) result.push(mask);
      return;
    }
    const len = clues[k];
    for (let i = start; i <= line.length - left + 1; i++) {
      if (line[i + len] !== 1 && !line.slice(i, i + len).includes(-1))
        place(
          i + len + 1,
          k + 1,
          left - len - 1,
          mask | (((1 << len) - 1) << i),
        );
      if (line[i] === 1) break;
    }
  }
  place(0, 0, need, 0);
  return result;
}

export function solve(clues: number[][], initial?: Cell[]) {
  const n = clues.length / 2,
    axes = lines(n);
  const board: Cell[] = initial?.slice() ?? Array(n * n).fill(0);
  let changed = true,
    passes = 0;
  while (changed) {
    changed = false;
    passes++;
    for (const [k, ids] of axes.entries()) {
      const opts = candidates(
        ids.map((i) => board[i]),
        clues[k],
      );
      if (!opts.length) return null;
      const all = opts.reduce((a, b) => a & b),
        any = opts.reduce((a, b) => a | b);
      ids.forEach((id, j) => {
        if (!board[id] && (all & (1 << j) || !(any & (1 << j)))) {
          board[id] = all & (1 << j) ? 1 : -1;
          changed = true;
        }
      });
    }
  }
  return { board, passes };
}

// Exact search stops at the second solution.
export function countSolutions(clues: number[][], initial?: Cell[]): number {
  const state = solve(clues, initial);
  if (!state) return 0;
  const { board } = state,
    id = board.indexOf(0);
  if (id < 0) return 1;
  board[id] = 1;
  const a = countSolutions(clues, board);
  if (a >= 2) return 2;
  board[id] = -1;
  return Math.min(2, a + countSolutions(clues, board));
}
