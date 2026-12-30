import { useRef, useState, type PointerEvent } from "react";
import type { Puzzle } from "./game";
import type { Cell } from "./engine";

type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function useTouch(
  { size, useGame }: Puzzle,
  tool: Cell | 2,
  step: number,
  zoom: (scale: number, p: Point, from: Point) => void,
) {
  const grid = useRef<HTMLDivElement>(null);
  const points = useRef(new Map<number, Point>()).current;
  const start = useRef(-1);
  const origin = useRef<Point>({ x: 0, y: 0 });
  const axis = useRef<"row" | "column" | null>(null);
  const [stroke, preview] = useState<{ ids: number[]; value: Cell }>({
    ids: [],
    value: 0,
  });
  const current = useRef(stroke);
  function draw(ids: number[], value: Cell) {
    current.current = { ids, value };
    preview(current.current);
  }
  function cell(p: Point, viewport: HTMLDivElement) {
    const box = grid.current!.getBoundingClientRect();
    const frame = viewport.getBoundingClientRect();
    // Frozen clues cover part of the scrolled grid. Never draw under them.
    const x = Math.min(
      frame.right - 1,
      Math.max(frame.left + grid.current!.offsetLeft + 1, p.x),
    );
    const y = Math.min(
      frame.bottom - 1,
      Math.max(frame.top + grid.current!.offsetTop + 1, p.y),
    );
    const index = (v: number) =>
      Math.max(0, Math.min(size - 1, Math.floor(v / step)));
    return index(y - box.top) * size + index(x - box.left);
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = { x: e.clientX, y: e.clientY };
    points.set(e.pointerId, p);
    if (
      points.size > 1 ||
      tool === 2 ||
      !grid.current?.contains(e.target as Node)
    ) {
      start.current = -1;
      draw([], 0);
      return;
    }
    origin.current = p;
    const id = (start.current = cell(p, e.currentTarget));
    axis.current = null;
    draw([id], useGame.getState().board[id] === tool ? 0 : tool);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const old = points.get(e.pointerId);
    if (!old) return;
    const p = { x: e.clientX, y: e.clientY },
      el = e.currentTarget;
    points.set(e.pointerId, p);
    const a = start.current;
    if (a < 0) {
      const other = [...points.values()].find((v) => v !== p);
      if (other) {
        const rect = el.getBoundingClientRect();
        zoom(
          (step * distance(other, p)) / Math.max(1, distance(other, old)),
          {
            x: (p.x + other.x) / 2 - rect.left,
            y: (p.y + other.y) / 2 - rect.top,
          },
          {
            x: (old.x + other.x) / 2 - rect.left,
            y: (old.y + other.y) / 2 - rect.top,
          },
        );
        return;
      }
      el.scrollBy((old.x - p.x) / points.size, (old.y - p.y) / points.size);
      return;
    }
    const b =
        distance(p, origin.current) < Math.min(step * 0.38, 6)
          ? a
          : cell(p, el),
      dx = (b % size) - (a % size),
      dy = Math.floor(b / size) - Math.floor(a / size);
    if (!axis.current && Math.max(Math.abs(dx), Math.abs(dy)) >= 2)
      axis.current = Math.abs(dx) >= Math.abs(dy) ? "row" : "column";
    const horizontal = axis.current
      ? axis.current === "row"
      : Math.abs(dx) >= Math.abs(dy);
    const delta = horizontal ? dx : dy;
    const ids = Array.from(
      { length: Math.abs(delta) + 1 },
      (_, j) => a + j * Math.sign(delta) * (horizontal ? 1 : size),
    );
    const value = current.current.value;
    const { board } = useGame.getState();
    draw(
      ids.filter(
        (i) =>
          i === a || tool === 0 || !board[i] || board[i] === (value || tool),
      ),
      value,
    );
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    if (!points.delete(e.pointerId)) return;
    if (start.current >= 0 && e.type === "pointerup") {
      const { ids, value } = current.current;
      useGame.getState().play(ids, value);
    }
    start.current = -1;
    draw([], 0);
  }
  return {
    grid,
    stroke,
    events: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
    },
  };
}
