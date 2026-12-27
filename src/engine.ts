export type Cell = 0 | 1 | -1;
// Can all groups still fit, respecting every mark? Memoize suffixes instead
// of enumerating all placements on every pointer move.
export function lineStatus(line: Cell[], groups: number[]) {
  const actual = runs(line);
  if (actual.join() === groups.join() && (groups.length || !line.includes(0)))
    return "complete";
  const cache = new Map<number, boolean>();
  function fits(i: number, k: number): boolean {
    if (k === groups.length) return !line.includes(1, i);
    if (i >= line.length) return false;
    const key = i * groups.length + k;
    if (cache.has(key)) return cache.get(key)!;
    const end = i + groups[k];
    const possible =
      (line[i] !== 1 && fits(i + 1, k)) ||
      (end <= line.length &&
        line[end] !== 1 &&
        !line.slice(i, end).includes(-1) &&
        fits(end + 1, k + 1));
    cache.set(key, possible);
    return possible;
  }
  return fits(0, 0) ? "open" : "conflict";
}
export function runs(line: number[]) {
  return line
    .map((v) => (v === 1 ? "#" : "."))
    .join("")
    .split(".")
    .filter(Boolean)
    .map((s) => s.length);
}
export function lines(size: number) {
  return Array.from({ length: size * 2 }, (_, i) =>
    Array.from({ length: size }, (_, j) =>
      i < size ? i * size + j : j * size + i - size,
    ),
  );
}
export function generate(rows: string[]) {
  const size = rows.length;
  if (size > 30 || rows.some((row) => row.length !== size || /[^.#]/.test(row)))
    throw Error("Invalid puzzle");
  const answer = Array.from(rows.join(""), (c) =>
    c === "#" ? 1 : -1,
  ) as Cell[];
  const axes = lines(size);
  return {
    size,
    answer,
    axes,
    clues: axes.map((ids) => runs(ids.map((i) => answer[i]))),
  };
}
export function matches(board: Cell[], answer: Cell[]) {
  return (
    board.length === answer.length &&
    answer.every((v, i) => (v === 1) === (board[i] === 1))
  );
}
