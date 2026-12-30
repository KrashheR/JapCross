import { describe, it, expect } from "vitest";
import { puzzles } from "./game";
import { runs, matches, lineStatus, type Cell } from "./engine";
import { countSolutions, solve, candidates } from "./solver";

describe.each(Object.entries(puzzles))(
  "%s",
  (_, { answer, clues, useGame, hintFor }) => {
    it("requires whole groups, handles empty clues and impossible gaps", () => {
      expect(lineStatus([1, 0, 0], [2])).toBe("open");
      expect(lineStatus([1, 1, 0], [2])).toBe("complete");
      expect(lineStatus([1, 1, 1], [2])).toBe("conflict");
      expect(lineStatus([-1, 0], [])).toBe("open");
      expect(lineStatus([-1, -1], [])).toBe("complete");
      expect(lineStatus([1, -1, 1], [2])).toBe("conflict");
    });
    it("agrees with exhaustive legal placements on all five-cell rows", () => {
      for (let n = 0; n < 243; n++) {
        const line = Array.from(
          { length: 5 },
          (_, i) => (Math.floor(n / 3 ** i) % 3) - 1,
        ) as Cell[];
        for (const groups of [[], [2], [1, 2], [1, 1, 1], [5]]) {
          expect(lineStatus(line, groups) === "conflict").toBe(
            !candidates(line, groups).length,
          );
        }
      }
    });
    it("counts separated groups", () => {
      expect(runs([0, 1, 1, -1, 1])).toEqual([2, 1]);
      expect(candidates([0, -1, 0], [2])).toEqual([]);
      expect(candidates([0, 0, 0], [2])).toEqual([3, 6]);
    });
    it("solves with line deductions alone", () =>
      expect(solve(clues)?.board).toEqual(answer));
    it("distinguishes unique, ambiguous and impossible puzzles", () => {
      expect(countSolutions(clues)).toBe(1);
      expect(countSolutions([[1], [1], [1], [1]])).toBe(2);
      expect(countSolutions([[1], []])).toBe(0);
    });
    it("accepts unmarked spaces but no extra ink", () => {
      expect(matches([1, 0], [1, -1])).toBe(true);
      expect(matches([1, 1], [1, -1])).toBe(false);
    });
    it("records one stroke, undoes, redoes, corrects and locks", () => {
      const game = useGame.getState;
      game().play([0, 1], 1);
      game().undo();
      expect(game().board.slice(0, 2)).toEqual([0, 0]);
      game().redo();
      expect(hintFor(game().board).error).toBe(true);
      game().undo();
      game().play(
        answer.flatMap((v, i) => (v === 1 ? [i] : [])),
        1,
      );
      game().undo();
      expect(game().done).toBe(true);
      expect(game().future).toHaveLength(0);
    });
  },
);
