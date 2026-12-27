import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight, Heart, RotateCcw } from "lucide-react";
import { answer, size, useGame } from "./game";
import { Board } from "./Board";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/cyrillic-600.css";
import "@fontsource/great-vibes/cyrillic-400.css";
import "@fontsource/manrope/latin-500.css";
import "@fontsource/manrope/cyrillic-500.css";
import "@fontsource/great-vibes/latin-400.css";
import "./style.css";

function Frame() {
  return (
    <div aria-hidden className="frame">
      {[0, 1, 2, 3].map((i) => (
        <svg key={i} viewBox="0 0 90 90" fill="currentColor">
          <path
            d="M0 73V18Q18 18 18 0H73M6 53V24Q23 23 24 6H53"
            fill="none"
            stroke="currentColor"
          />
          <path d="M3 10Q3 3 10 3Q10 10 3 10M14 14Q21 11 16 9Q13 9 14 14M9 16Q11 21 14 14Q9 13 9 16" />
          <circle cx="59" cy="6" r="1.6" />
          <circle cx="6" cy="59" r="1.6" />
        </svg>
      ))}
    </div>
  );
}
function Welcome({ start }: { start: () => void }) {
  const past = useGame((s) => s.past);
  return (
    <main className="paper welcome">
      <Frame />
      <img
        src="./tea.webp"
        alt="Бирюзовый чайник и запечатанный конверт"
        fetchPriority="high"
      />
      <h1>Bonus Gift</h1>
      <div className="ornament" aria-hidden>
        <i />✦<i />
      </div>
      <p>Малыш, покажи свой скилл</p>
      <button className="primary" onClick={start}>
        {past.length ? "Продолжить" : "Начать"}
        <ArrowRight size={21} strokeWidth={1.6} />
      </button>
    </main>
  );
}
function Victory({ instant }: { instant: boolean }) {
  const [play, setPlay] = useState(0);
  const skip = useReducedMotion() || (!play && instant);
  return (
    <motion.main
      className="paper final"
      initial={{ backgroundColor: "#fffaf2" }}
      animate={{ backgroundColor: "#fff4ef" }}
      transition={{ duration: skip ? 0 : 3 }}
    >
      <Frame />
      <div className="reveal" key={play}>
        {!skip && (
          <motion.div
            className="pixels"
            style={{ gridTemplateColumns: "repeat(" + size + ",1fr)" }}
            initial={{ opacity: 0 }}
            animate={{
              opacity: [0, 1, 1, 0],
              scale: [1, 1, 0.93, 0.7],
              color: ["#478c83", "#478c83", "#df8999", "#df8999"],
              filter: ["blur(0px)", "blur(0px)", "blur(0px)", "blur(7px)"],
            }}
            transition={{ duration: 2.65, times: [0, 0.22, 0.72, 1] }}
          >
            {answer.map((v, i) => (
              <span
                key={i}
                style={{ background: v === 1 ? "currentColor" : "transparent" }}
              />
            ))}
          </motion.div>
        )}
        <motion.div
          initial={skip ? false : { opacity: 0, scale: 0.82 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 2.12, duration: 1.22 }}
        >
          <div className="hearts">
            {[-1, 0, 1].map((i) => (
              <motion.div
                key={i}
                animate={skip ? {} : { y: [0, -7, 0] }}
                transition={{
                  delay: 3 + i * 0.35,
                  duration: 3,
                  repeat: Infinity,
                }}
              >
                <Heart
                  size={i ? 14 : 31}
                  style={{ transform: "rotate(" + i * 23 + "deg)" }}
                  fill="currentColor"
                />
              </motion.div>
            ))}
          </div>
          <h1>Я тебя люблю.</h1>
          <motion.p
            initial={skip ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 3.15, duration: 1.1 }}
          >
            и мне очень нравится каждый день узнавать тебя все больше
          </motion.p>
        </motion.div>
        <motion.button
          initial={skip ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 4, duration: 0.5 }}
          onClick={() => setPlay(play + 1)}
        >
          <RotateCcw size={15} />
          Открыть ещё раз
        </motion.button>
      </div>
    </motion.main>
  );
}
const finished = useGame.getState().done;
function App({ preview = false }: { preview?: boolean }) {
  const [started, start] = useState(false);
  const [reveal, setReveal] = useState(false);
  useEffect(() => {
    if (!preview) return;
    const timer = window.setTimeout(() => setReveal(true), 1100);
    return () => window.clearTimeout(timer);
  }, [preview]);
  const savedDone = useGame((s) => s.done),
    done = preview ? reveal : savedDone,
    playing = preview || started,
    reduce = useReducedMotion();
  return (
    <div className={"scene " + (done ? "rose" : playing ? "playing" : "")}>
      <AnimatePresence mode="wait">
        <motion.div
          className={playing && !done ? "stage game-stage" : "stage"}
          key={done ? "end" : playing ? "game" : "intro"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: {
              duration: reduce ? 0 : 0.38,
              delay: playing && !reduce ? 0.4 : 0,
            },
          }}
          transition={{ duration: reduce ? 0 : 0.32 }}
        >
          {done ? (
            <Victory instant={!preview && finished} />
          ) : playing ? (
            <Board preview={preview} />
          ) : (
            <Welcome start={() => start(true)} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
function Development() {
  const [run, setRun] = useState(0);
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.repeat) return;
      if (event.code === "Escape") setRun(0);
      if (
        event.code === "KeyV" &&
        event.shiftKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.metaKey
      ) {
        event.preventDefault();
        setRun((n) => n + 1);
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, []);
  return (
    <>
      <div hidden={!!run}>
        <App />
      </div>
      {run > 0 && <App key={run} preview />}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  import.meta.env.DEV ? <Development /> : <App />,
);
