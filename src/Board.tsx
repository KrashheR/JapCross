import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Hand,
  Square,
  X,
  Eraser,
  Lightbulb,
  CircleHelp,
  Minus,
  Plus,
  Minimize,
} from "lucide-react";
import type { Puzzle } from "./game";
import { useTouch } from "./touch";
import { lineStatus, type Cell } from "./engine";
import { useMemo } from "react";
import { flushSync } from "react-dom";

const tools = [
  [1, Square, "Закрасить"],
  [-1, X, "Крестик"],
  [0, Eraser, "Стереть"],
  [2, Hand, "Сдвиг"],
] as const;
function Help({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={close}
      className="m-auto rounded-3xl shadow-xl p-6"
    >
      <h2>Как играть</h2>
      <p>
        Числа слева и сверху показывают длину групп закрашенных клеток по
        порядку. Между группами оставь хотя бы одну пустую клетку.
      </p>
      <div className="flex items-center justify-center gap-1">
        <b className="mr-3">3 1</b>
        {[1, 1, 1, 0, 1].map((v, i) => (
          <span key={i} className={"sample " + (v ? "ink" : "")}>
            {!v && "×"}
          </span>
        ))}
      </div>
      <p>
        Начни со строк с нулём. Они полностью пустые. Отметь их крестиками. Для
        победы достаточно закрасить рисунок.
      </p>
      <p>
        Счётчик показывает, сколько строк и столбцов совпадает с числами.
        Красные числа означают, что с текущими отметками ряд решить нельзя.
      </p>
      <p>
        Проведи по ряду, чтобы отметить сразу несколько клеток. Повторное
        касание снимает отметку.
      </p>
      <p>
        Разведи два пальца для увеличения. Чтобы сдвинуть поле одной рукой,
        потяни за область чисел или выбери «Сдвиг».
      </p>
      <button className="primary" onClick={() => ref.current?.close()}>
        Понятно
      </button>
    </dialog>
  );
}
function Numbers({
  puzzle: { axes, clues },
  k,
  board,
  active,
  status,
}: {
  puzzle: Puzzle;
  status: ReturnType<typeof lineStatus>;
  k: number;
  board: Cell[];
  active: boolean;
}) {
  const values = clues[k],
    line = axes[k].map((i) => board[i]);
  // Only cross off individual runs sealed by known blanks from either edge.
  const marked = new Set<number>();
  for (const reverse of [false, true]) {
    let pos = reverse ? values.length - 1 : 0,
      len = 0;
    for (const v of [...(reverse ? line.slice().reverse() : line), -1]) {
      if (!v) break;
      if (v === 1) len++;
      else if (len) {
        if (values[pos] !== len) break;
        marked.add(pos);
        pos += reverse ? -1 : 1;
        len = 0;
      }
    }
  }
  return (
    <div className={"numbers " + (active ? "active " : "") + status}>
      {(values.length ? values : [0]).map((v, i) => (
        <span
          key={i}
          className={
            status === "open" && marked.has(i) ? "line-through opacity-50" : ""
          }
        >
          {v}
        </span>
      ))}
    </div>
  );
}

export function Board({
  preview = false,
  puzzle,
  back,
  emoji,
}: {
  preview?: boolean;
  puzzle: Puzzle;
  back: () => void;
  emoji: React.ReactNode;
}) {
  const { size, axes, clues, hintFor, useGame, answer } = puzzle;
  const game = useGame(),
    board = preview ? answer.map((v) => (v === 1 ? 1 : 0)) : game.board;
  const [help, setHelp] = useState(false);
  const [tool, setTool] = useState<Cell | 2>(1);
  const [focus, setFocus] = useState(-1);
  const [notice, setNotice] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(10);
  const [level, setLevel] = useState(0);
  const step = Math.max(level, fit);
  const left = Math.min(90, step * 5),
    top = Math.min(72, step * 4);
  useLayoutEffect(() => {
    const el = box.current!;
    const watch = new ResizeObserver(() =>
      setFit(
        Math.min(el.clientWidth / (size + 5), el.clientHeight / (size + 4)),
      ),
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  function zoom(next: number, p?: { x: number; y: number }, from = p) {
    const el = box.current!,
      scale = Math.min(42, Math.max(fit, next));
    const bounds = el.getBoundingClientRect();
    const before = grid.current!.getBoundingClientRect();
    const x =
      ((from?.x ?? (el.clientWidth + left) / 2) + bounds.left - before.left) /
      step;
    const y =
      ((from?.y ?? (el.clientHeight + top) / 2) + bounds.top - before.top) /
      step;
    flushSync(() => setLevel(scale <= fit ? 0 : scale));
    const after = grid.current!.getBoundingClientRect();
    el.scrollBy(
      after.left -
        bounds.left +
        x * scale -
        (p?.x ?? (el.clientWidth + Math.min(90, scale * 5)) / 2),
      after.top -
        bounds.top +
        y * scale -
        (p?.y ?? (el.clientHeight + Math.min(72, scale * 4)) / 2),
    );
  }
  const { stroke, grid, events } = useTouch(puzzle, tool, step, zoom);
  const last = stroke.ids.at(-1) ?? focus;
  function hint() {
    const { id, value, error } = hintFor(board);
    game.play([id], value, true);
    setFocus(id);
    setNotice(error ? "Исправлена ошибка" : "Открыта клетка");
    const el = box.current!;
    el.scrollTo(
      ((id % size) + 0.5) * step - (el.clientWidth - left) / 2,
      (Math.floor(id / size) + 0.5) * step - (el.clientHeight - top) / 2,
    );
  }
  const states = useMemo(
    () =>
      axes.map((ids, k) =>
        game.done || preview
          ? "complete"
          : lineStatus(
              ids.map((i) => board[i]),
              clues[k],
            ),
      ),
    [board, game.done, preview],
  );
  const solved = states.filter((s) => s === "complete").length;
  return (
    <main inert={preview} className="game flex flex-col mx-auto">
      <header className="flex items-center justify-between">
        <button aria-label="К выбору" onClick={back}>
          <ArrowLeft />
        </button>
        <h1 className="flex">{emoji}</h1>
        <button aria-label="Как играть" onClick={() => setHelp(true)}>
          <CircleHelp />
        </button>
      </header>
      <div className="progress flex gap-3 items-center text-sm">
        <span>
          {size} × {size}
        </span>
        <div
          className="track grow"
          role="progressbar"
          aria-label="Решено строк и столбцов"
          aria-valuenow={solved}
          aria-valuemax={axes.length}
          aria-valuemin={0}
        >
          <div style={{ width: (solved / axes.length) * 100 + "%" }} />
        </div>
        <span>
          Решено {solved} из {axes.length}
        </span>
      </div>
      <div className="actions flex items-center justify-between">
        <button
          disabled={!game.past.length}
          aria-label="Отменить"
          onClick={game.undo}
        >
          <Undo2 />
        </button>
        <button
          disabled={!game.future.length}
          aria-label="Повторить"
          onClick={game.redo}
        >
          <Redo2 />
        </button>
        <button aria-label="Подсказка" onClick={hint}>
          <Lightbulb size={19} />
          <span>Подсказка</span>
        </button>
        <button
          aria-label="Уменьшить"
          disabled={step <= fit}
          onClick={() => zoom(step <= 32 ? fit : Math.max(32, step - 8))}
        >
          <Minus />
        </button>
        <button aria-label="Всё поле" onClick={() => zoom(fit)}>
          <Minimize size={18} />
        </button>
        <button
          aria-label="Увеличить"
          disabled={step >= 42}
          onClick={() => zoom(step < 32 ? 32 : step + 8)}
        >
          <Plus />
        </button>
      </div>
      <div
        ref={box}
        className="viewport"
        {...events}
        onPointerDown={(e) => {
          setNotice("");
          setFocus(-1);
          events.onPointerDown(e);
        }}
        onContextMenu={(e) => e.preventDefault()}
        style={
          {
            "--s": step + "px",
            "--l": left + "px",
            "--t": top + "px",
            "--n": size,
            "--f": Math.min(14, step * 0.77) + "px",
          } as CSSProperties
        }
      >
        <div className="sheet">
          <div className="top">
            <div className="corner">
              {stroke.ids.length > 1 ? (
                <strong>× {stroke.ids.length}</strong>
              ) : last >= 0 ? (
                Math.floor(last / size) + 1 + " · " + ((last % size) + 1)
              ) : (
                "✧"
              )}
            </div>
            {axes.slice(size).map((_, i) => (
              <Numbers
                puzzle={puzzle}
                key={i}
                k={size + i}
                status={states[size + i]}
                board={board}
                active={last % size === i}
              />
            ))}
          </div>
          <div className="flex">
            <div className="left">
              {axes.slice(0, size).map((_, i) => (
                <Numbers
                  puzzle={puzzle}
                  key={i}
                  k={i}
                  status={states[i]}
                  board={board}
                  active={Math.floor(last / size) === i}
                />
              ))}
            </div>
            <div className="gridboard" ref={grid}>
              {board.map((v, i) => {
                const val = stroke.ids.includes(i) ? stroke.value : v;
                return (
                  <div
                    key={i}
                    className={
                      "cell " +
                      (last >= 0 &&
                      (i % size === last % size ||
                        Math.floor(i / size) === Math.floor(last / size))
                        ? "guide "
                        : "") +
                      (val === 1 ? "ink" : val === -1 ? "cross" : "") +
                      (i === focus ? " ring-2 ring-inset ring-amber-500" : "") +
                      ((i % size) % 5 === 0 ? " col" : "") +
                      (Math.floor(i / size) % 5 === 0 ? " row" : "")
                    }
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <div className="caption text-center" aria-live="polite">
        {notice ||
          (states.includes("conflict")
            ? "В выделенных красным рядах есть ошибка"
            : "") ||
          (tool === 2
            ? "Потяни поле, чтобы переместить его"
            : step === fit
              ? "Разведи два пальца или нажми + для увеличения"
              : "Потяни за область чисел, чтобы сдвинуть поле")}
      </div>
      <nav className="flex">
        {tools.map(([v, Icon, name]) => (
          <button key={v} aria-pressed={tool === v} onClick={() => setTool(v)}>
            <Icon fill={v === 1 ? "currentColor" : "none"} size={21} />
            {name}
          </button>
        ))}
      </nav>
      {help && <Help close={() => setHelp(false)} />}
    </main>
  );
}
