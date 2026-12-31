import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowLeft, Heart, RotateCcw } from "lucide-react";
import { puzzles } from "./game";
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
const cards = {
  sweet: {
    emoji: <img src="./1f970.png" alt="🥰" className="emoji" />,
    label: "Нежный",
    title: "Я хочу с тобой…",
    phrases: [
      "Гулять до утра",
      "На море",
      "В горы",
      "В палатку",
      "В музеи",
      "Засыпать в обнимку",
      "Целоваться",
      "Разговаривать до утра",
      "На концерт",
      "Смотреть наши любимые сериалы",
      "В бильярд",
      "Рисовать",
      "Играть в настолки",
      "Играть в плойку",
      "Смотреть тиктоки",
      "Встречать рассветы",
      "Провожать закаты",
      "Танцевать на кухне",
      "Готовить пиццу",
      "Путешествовать без плана",
      "Смотреть на звёзды",
      "Валяться весь день в кровати",
      "Фоткаться в фотобудке",
      "Петь династию в машине",
      "Состариться",
    ],
  },
  hot: {
    emoji: <img src="./1f608.png" alt="😈" className="emoji" />,
    label: "Страстный",
    title: "Я тебя хочу",
    phrases: [
      "Стоя",
      "Сверху",
      "Снизу",
      "Без презерватива",
      "Раком",
      "В машине",
      "На моём лице",
      "В наручниках",
      "Грубо",
      "Мягко",
      "До утра",
      "В палатке",
      "В ванной",
      "В душе",
      "С завязанными глазами",
      "Ещё раз",
      "И ещё раз",
      "При свечах",
      "Перед зеркалом",
      "На кухне",
      "На диване",
      "С завязанными руками",
      "Когда ты командуешь",
      "Когда командую я",
      "Вместо завтрака",
    ],
  },
};
type Mood = keyof typeof cards;
function Choice({ mood, start }: { mood: Mood; start: () => void }) {
  const { done, past } = puzzles[mood].useGame();
  const { label, emoji } = cards[mood];
  return (
    <button className={mood} onClick={start} aria-label={label}>
      <span>{emoji}</span>
      {done ? "Открыть снова" : past.length ? "Продолжить" : null}
    </button>
  );
}
function Welcome({ start }: { start: (m: Mood) => void }) {
  return (
    <main className="paper welcome">
      <Frame />
      <img
        src="./tea.webp"
        alt="Бирюзовый чайник и запечатанный конверт"
        fetchPriority="high"
      />
      <h1>Моей Наташе</h1>
      <div className="ornament" aria-hidden>
        <i />✦<i />
      </div>
      <p>
        Малыш, я загадал два желания.
        <br />С какого начнём?
      </p>
      <div className="choices">
        {(["sweet", "hot"] as const).map((m) => (
          <Choice key={m} mood={m} start={() => start(m)} />
        ))}
      </div>
    </main>
  );
}
const batchSize = 5;
function Wishes({ mood, instant }: { mood: Mood; instant: boolean }) {
  const [phrases] = useState(() => {
    const list = [...cards[mood].phrases];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  });
  const [start, setStart] = useState(instant ? 0 : -1);
  useEffect(() => {
    const next = start < 0 ? 0 : start + batchSize;
    const timer = window.setTimeout(
      () => setStart(next < phrases.length ? next : 0),
      start < 0 ? 2600 : 6000,
    );
    return () => window.clearTimeout(timer);
  }, [start, phrases.length]);
  if (start < 0) return null;
  return (
    <div className="wishes">
      {phrases.slice(start, start + batchSize).map((phrase, i) => (
        <span key={phrase} style={{ animationDelay: i * 0.17 + "s" }}>
          {phrase}
        </span>
      ))}
    </div>
  );
}
function Victory({
  instant,
  mood,
  back,
}: {
  instant: boolean;
  mood: Mood;
  back: () => void;
}) {
  const { answer, size } = puzzles[mood];
  const [play, setPlay] = useState(0);
  const skip = useReducedMotion() || (!play && instant);
  return (
    <motion.main
      className={"paper final " + mood}
      initial={{ backgroundColor: "#fffaf2" }}
      animate={{ backgroundColor: mood === "hot" ? "#421729" : "#fff4ef" }}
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
          className="message"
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
          <h1>{cards[mood].title}</h1>
        </motion.div>
        <motion.div
          className="cloud"
          initial={skip ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.7, duration: 1 }}
        >
          <Wishes mood={mood} instant={!!skip} />
        </motion.div>
        <motion.div
          className="final-actions"
          initial={skip ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 3, duration: 0.5 }}
        >
          <button onClick={back}>
            <ArrowLeft size={16} />К выбору
          </button>
          <button onClick={() => setPlay(play + 1)}>
            <RotateCcw size={15} />
            Открыть ещё раз
          </button>
        </motion.div>
      </div>
    </motion.main>
  );
}
function App({
  preview = false,
  onSelect,
  onBack,
}: {
  preview?: Mood | false;
  onSelect?: (m: Mood) => void;
  onBack?: () => void;
}) {
  const [selected, select] = useState<Mood | null>(null);
  const [instant, setInstant] = useState(false);
  const mood = preview || selected || "sweet";
  const puzzle = puzzles[mood];
  const back = () => {
    select(null);
    onBack?.();
  };
  const [reveal, setReveal] = useState(false);
  useEffect(() => {
    if (!preview) return;
    const timer = window.setTimeout(() => setReveal(true), 1100);
    return () => window.clearTimeout(timer);
  }, [preview]);
  const savedDone = puzzle.useGame((s) => s.done),
    done = preview ? reveal : !!selected && savedDone,
    playing = preview || !!selected,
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
            <Victory mood={mood} back={back} instant={!preview && instant} />
          ) : playing ? (
            <Board
              puzzle={puzzle}
              emoji={cards[mood].emoji}
              back={back}
              preview={!!preview}
            />
          ) : (
            <Welcome
              start={(m) => {
                setInstant(puzzles[m].useGame.getState().done);
                select(m);
                onSelect?.(m);
              }}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
function Development() {
  const [mood, setMood] = useState<Mood>("sweet");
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
        <App onSelect={setMood} />
      </div>
      {run > 0 && <App key={run} preview={mood} onBack={() => setRun(0)} />}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  import.meta.env.DEV ? <Development /> : <App />,
);
