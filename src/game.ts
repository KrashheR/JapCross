import { browserStorage } from "./storage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import cats from "./cats.json";
import fire from "./fire.json";
import { generate, matches, type Cell } from "./engine";
import { solve } from "./solver";

type Move = { ids: number[]; before: Cell[]; after: Cell };
type Game = {
  board: Cell[];
  past: Move[];
  future: Move[];
  hints: number;
  done: boolean;
  play: (ids: number[], after: Cell, hint?: boolean) => void;
  undo: () => void;
  redo: () => void;
};
function createPuzzle(data: string[], name: string) {
  const puzzle = generate(data);
  const { answer, clues } = puzzle;
  const useGame = create<Game>()(
    persist(
      (set, get) => ({
        board: Array(answer.length).fill(0),
        past: [],
        future: [],
        hints: 0,
        done: false,
        play(ids, after, hint = false) {
          const s = get();
          if (s.done) return;
          const changed = ids.filter(
            (i) => i >= 0 && i < answer.length && s.board[i] !== after,
          );
          if (!changed.length) return;
          const move = {
            ids: changed,
            before: changed.map((i) => s.board[i]),
            after,
          };
          const board = s.board.slice();
          changed.forEach((i) => (board[i] = after));
          set({
            board,
            past: [...s.past, move],
            future: [],
            done: matches(board, answer),
            hints: s.hints + Number(hint),
          });
        },
        undo() {
          const s = get(),
            m = s.past.at(-1);
          if (!m || s.done) return;
          const board = s.board.slice();
          m.ids.forEach((i, j) => (board[i] = m.before[j]));
          set({ board, past: s.past.slice(0, -1), future: [...s.future, m] });
        },
        redo() {
          const s = get(),
            m = s.future.at(-1);
          if (!m || s.done) return;
          const board = s.board.slice();
          m.ids.forEach((i) => (board[i] = m.after));
          set({
            board,
            past: [...s.past, m],
            future: s.future.slice(0, -1),
            done: matches(board, answer),
          });
        },
      }),
      {
        name,
        storage: browserStorage<Game>(),
        merge: (saved, initial) => {
          const state = saved as Game | undefined;
          if (
            !state ||
            !Array.isArray(state.board) ||
            state.board.length !== answer.length ||
            !state.board.every((v) => [0, 1, -1].includes(v)) ||
            !Array.isArray(state.past) ||
            !Array.isArray(state.future)
          )
            return initial;
          return { ...initial, ...state, done: matches(state.board, answer) };
        },
      },
    ),
  );

  function hintFor(board: Cell[]) {
    const error = board.findIndex((v, i) => v && v !== answer[i]);
    if (error >= 0) return { id: error, value: answer[error], error: true };
    const next = solve(clues, board)!.board;
    const id = next.findIndex((v, i) => v === 1 && !board[i]);
    return { id, value: next[id], error: false };
  }

  return { ...puzzle, useGame, hintFor };
}
export const puzzles = {
  sweet: createPuzzle(cats, "bonus-cats-v1"),
  hot: createPuzzle(fire, "bonus-fire-v1"),
};
export type Puzzle = ReturnType<typeof createPuzzle>;
