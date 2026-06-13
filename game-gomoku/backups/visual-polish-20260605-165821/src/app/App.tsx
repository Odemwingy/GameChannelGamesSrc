import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  Undo2,
  RotateCcw,
  Flag,
  BookOpen,
  Settings as SettingsIcon,
  LogOut,
  Crown,
  Handshake,
  Cpu,
  User,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./components/ui/dialog";
import { Button } from "./components/ui/button";
import { Progress } from "./components/ui/progress";
import { ChessBoard } from "./components/ChessBoard";
import { CapturedPiece } from "./components/ChessPiece";
import { SettingsModal, type Settings } from "./components/SettingsModal";
import {
  initialState,
  makeMove,
  undoMove,
  gameStatus,
  aiMove,
  capturedPieces,
  pieceValue,
  restoreGameState,
  serializeGameState,
  type GameState,
  type Square,
} from "./chess/engine";
import { t, detectLang, type Lang } from "./chess/i18n";
import { GameInput, type GameInputEvent } from "./core/game-input";
import { gameStorage } from "./core/safe-storage";

type Screen = "loading" | "home" | "game";
type PlayMode = "solo" | "online";
type SavedMatch = {
  state: unknown;
  elapsed: number;
  mode: PlayMode;
  resignedBy: "w" | "b" | null;
};

const DEFAULT_SETTINGS: Settings = {
  sound: true,
  skin: "classic",
  showCoords: true,
  showLastMove: true,
  lang: detectLang(),
};

// --- tiny sound helper (web audio, no assets) ---
function useSfx(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  return (kind: "move" | "capture" | "win") => {
    if (!enabled) return;
    try {
      if (!ctxRef.current)
        ctxRef.current = new (window.AudioContext ||
          (window as any).webkitAudioContext)();
      const ctx = ctxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const freq = kind === "move" ? 480 : kind === "capture" ? 220 : 660;
      osc.frequency.value = freq;
      osc.type = "triangle";
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {}
  };
}

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m.toString().padStart(2, "0")}:${r.toString().padStart(2, "0")}`;
}

const GameSDK = {
  ready() {
    if (typeof window === "undefined") return;
    window.parent?.postMessage({ event: "ready" }, "*");
  },
  action(type: string, payload: Record<string, unknown>) {
    if (typeof window === "undefined") return;
    window.parent?.postMessage(
      {
        event: "gameAction",
        action: {
          actionId: crypto.randomUUID(),
          type,
          payload,
          clientTs: Date.now(),
        },
      },
      "*",
    );
  },
  gameEnd(score: number, result: "win" | "lose" | "draw" | "completed") {
    if (typeof window === "undefined") return;
    window.parent?.postMessage({ event: "gameEnd", score, result }, "*");
  },
  exit() {
    if (typeof window === "undefined") return;
    window.parent?.postMessage({ event: "exit" }, "*");
  },
};

export default function App() {
  const savedMatchRef = useRef(readSavedMatch());
  const [screen, setScreen] = useState<Screen>("loading");
  const [progress, setProgress] = useState(0);
  const [settings, setSettings] = useState<Settings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readSettings(),
  }));
  const lang = settings.lang;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);

  const [state, setState] = useState<GameState>(() => savedMatchRef.current?.state ?? initialState());
  const [selected, setSelected] = useState<Square | null>(null);
  const [elapsed, setElapsed] = useState(() => savedMatchRef.current?.elapsed ?? 0);
  const [resultOpen, setResultOpen] = useState(false);
  const [resignedBy, setResignedBy] = useState<"w" | "b" | null>(
    () => savedMatchRef.current?.resignedBy ?? null,
  );
  const [mode, setMode] = useState<PlayMode>(() => savedMatchRef.current?.mode ?? "solo");
  const resultReportedRef = useRef(false);
  const inputRef = useRef(new GameInput());
  const playSfx = useSfx(settings.sound);

  // loading progression
  useEffect(() => {
    if (screen !== "loading") return;
    const start = Date.now();
    const id = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / 1200);
      setProgress(Math.round(t * 100));
      if (t >= 1) {
        clearInterval(id);
        setTimeout(() => {
          GameSDK.ready();
          setScreen(savedMatchRef.current ? "game" : "home");
        }, 150);
      }
    }, 60);
    return () => clearInterval(id);
  }, [screen]);

  useEffect(() => {
    gameStorage.setJSON("settings", settings);
  }, [settings]);

  // timer
  useEffect(() => {
    if (screen !== "game") return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [screen]);

  const status = useMemo(() => gameStatus(state), [state]);

  useEffect(() => {
    const input = inputRef.current;
    input.bindKeyboard();
    return () => input.destroy();
  }, []);

  // AI turn (solo: player is white, AI is black)
  useEffect(() => {
    if (screen !== "game") return;
    if (state.turn !== "b") return;
    if (mode !== "solo") return;
    if (status.kind !== "ongoing") return;
    const id = setTimeout(() => {
      const m = aiMove(state);
      if (!m) return;
      const captured = state.board[m.to.r][m.to.c];
      const next = makeMove(state, m.from, m.to);
      if (next) {
        setState(next);
        playSfx(captured ? "capture" : "move");
      }
    }, 550);
    return () => clearTimeout(id);
  }, [state, screen, status]);

  const startGame = useCallback((nextMode: PlayMode = "solo") => {
    setMode(nextMode);
    setState(initialState());
    setSelected(null);
    setElapsed(0);
    setResignedBy(null);
    setResultOpen(false);
    resultReportedRef.current = false;
    gameStorage.remove("match");
    setScreen("game");
  }, []);

  useEffect(() => {
    if (screen !== "game") return;
    if (status.kind !== "ongoing" || resignedBy) return;
    gameStorage.setJSON("match", {
      state: serializeGameState(state),
      elapsed,
      mode,
      resignedBy,
    });
  }, [screen, state, elapsed, mode, resignedBy, status]);

  const handleMove = (from: Square, to: Square) => {
    if (state.turn !== "w") return;
    const captured = state.board[to.r][to.c];
    const next = makeMove(state, from, to);
    if (next) {
      setState(next);
      setSelected(null);
      GameSDK.action("MOVE_PIECE", { from, to, mode });
      playSfx(captured ? "capture" : "move");
    }
  };

  const handleUndo = () => {
    // undo two plies (player + AI) so player keeps the turn
    let s: GameState | null = state;
    for (let i = 0; i < 2; i++) {
      const u = undoMove(s);
      if (!u) break;
      s = u;
    }
    if (s !== state && s) {
      setState(s);
      setSelected(null);
      setResultOpen(false);
      setResignedBy(null);
    }
  };

  const handleRestart = () => startGame();
  const handleResign = () => {
    setResignedBy("w");
    reportResultOnce(status, "w", whiteScore, blackScore, resultReportedRef);
    gameStorage.remove("match");
    setResultOpen(true);
  };
  const handleExit = () => setExitOpen(true);
  const confirmExit = () => {
    setExitOpen(false);
    GameSDK.exit();
    setScreen("home");
  };

  const caps = capturedPieces(state);
  const whiteScore = caps.byWhite.reduce((s, p) => s + pieceValue(p), 0);
  const blackScore = caps.byBlack.reduce((s, p) => s + pieceValue(p), 0);

  const handleInput = useCallback(
    (event: GameInputEvent) => {
      if (screen !== "game") return;
      if (event.type === "undo") handleUndo();
      if (event.type === "restart") handleRestart();
      if (event.type === "resign") handleResign();
      if (event.type === "rules") setRulesOpen(true);
      if (event.type === "settings") setSettingsOpen(true);
      if (event.type === "exit") handleExit();
    },
    [screen, state, status, whiteScore, blackScore],
  );

  useEffect(() => inputRef.current.on(handleInput), [handleInput]);

  // result detection
  useEffect(() => {
    if (status.kind !== "ongoing" && screen === "game") {
      playSfx("win");
      reportResultOnce(status, null, whiteScore, blackScore, resultReportedRef);
      gameStorage.remove("match");
      setTimeout(() => setResultOpen(true), 350);
    }
  }, [status, screen, whiteScore, blackScore, playSfx]);

  const turnLabel =
    status.kind === "ongoing"
      ? state.turn === "w"
        ? t("whiteTurn", lang)
        : t("blackTurn", lang)
      : status.kind === "checkmate"
        ? t("checkmate", lang)
        : status.kind === "stalemate"
          ? t("stalemate", lang)
          : t("draw", lang);

  const checkBanner = status.kind === "ongoing" && status.check ? t("check", lang) : null;

  // ---------- RENDER ----------
  return (
    <div
      className="chess-app-bg size-full min-h-screen"
      style={{
        color: "#e5e7eb",
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Noto Sans SC", sans-serif',
      }}
    >
      <AnimatePresence mode="wait">
        {screen === "loading" && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen flex flex-col items-center justify-center gap-6 px-6"
          >
            <motion.div
              animate={{ rotate: [0, 8, -8, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              style={{ fontSize: 96, lineHeight: 1 }}
            >
              ♚
            </motion.div>
            <div style={{ fontSize: 28, letterSpacing: 2 }}>
              {t("appTitle", lang)}
            </div>
            <div className="w-64">
              <Progress value={progress} />
            </div>
            <div className="opacity-60">{t("loading", lang)}</div>
          </motion.div>
        )}

        {screen === "home" && (
          <motion.div
            key="home"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="min-h-screen flex flex-col items-center justify-center px-6"
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
              style={{ fontSize: 80 }}
            >
              ♛
            </motion.div>
            <h1
              style={{
                fontSize: 44,
                letterSpacing: 4,
                marginTop: 8,
                marginBottom: 32,
              }}
            >
              {t("appTitle", lang)}
            </h1>
            <div className="w-full max-w-md grid grid-cols-2 gap-4">
              <HomePrimaryButton onClick={() => startGame("solo")} label={t("solo", lang)} icon={<Cpu size={20} />} />
              <HomePrimaryButton
                onClick={() => startGame("online")}
                label={t("online", lang)}
                icon={<User size={20} />}
              />
            </div>
            <div className="w-full max-w-md grid grid-cols-3 gap-3 mt-4">
              <HomeSecondaryButton onClick={() => setRulesOpen(true)} label={t("rules", lang)} icon={<BookOpen size={16} />} />
              <HomeSecondaryButton onClick={() => setSettingsOpen(true)} label={t("settings", lang)} icon={<SettingsIcon size={16} />} />
              <HomeSecondaryButton
                onClick={() => {
                  GameSDK.exit();
                  if (typeof window !== "undefined") window.close();
                }}
                label={t("exit", lang)}
                icon={<LogOut size={16} />}
              />
            </div>
          </motion.div>
        )}

        {screen === "game" && (
          <motion.div
            key="game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="game-screen min-h-screen flex flex-col"
          >
            {/* Top bar (outside game window) */}
            <div className="game-topbar w-full px-4 md:px-8 py-3 flex items-center justify-between border-b border-white/5">
              <button
                onClick={() => setScreen("home")}
                className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-white/5 active:scale-95 transition"
              >
                <ArrowLeft size={18} />
                <span>{t("back", lang)}</span>
              </button>
              <div className="text-center">
                <div style={{ letterSpacing: 2 }}>{t("appTitle", lang)}</div>
                <div className="opacity-70" style={{ fontSize: 13 }}>
                  {turnLabel}
                  {mode === "online" && (
                    <span className="ml-2 text-blue-300">{t("onlineStub", lang)}</span>
                  )}
                  {checkBanner && (
                    <span className="ml-2 text-red-400">{checkBanner}</span>
                  )}
                </div>
              </div>
              <div
                className="px-3 py-1 rounded-md bg-white/5"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatTime(elapsed)}
              </div>
            </div>

            {/* Mobile top: both players */}
            <div className="mobile-player-strip md:hidden px-4 py-3 flex items-center gap-2">
              <PlayerCard
                compact
                name={t("you", lang)}
                color="w"
                score={whiteScore}
                captured={caps.byWhite}
                active={state.turn === "w"}
              />
              <div className="px-2 opacity-60">VS</div>
              <PlayerCard
                compact
                name={t("ai", lang)}
                color="b"
                score={blackScore}
                captured={caps.byBlack}
                active={state.turn === "b"}
              />
            </div>

            {/* Center area with game window */}
            <div className="game-stage flex-1 w-full px-4 md:px-8 py-4 flex justify-center">
              <div
                className="game-table w-full"
              >
                <div
                  className="game-surface rounded-2xl"
                  style={{
                    background: "rgba(15,23,42,0.65)",
                    boxShadow:
                      "0 24px 60px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.05)",
                    padding: 16,
                  }}
                >
                  <div className="game-layout flex flex-col md:grid md:gap-6 gap-4 items-stretch">
                    {/* Left: player 1 (desktop only) */}
                    <div className="desktop-panel hidden md:flex flex-col">
                      <PlayerCard
                        name={t("you", lang)}
                        color="w"
                        score={whiteScore}
                        captured={caps.byWhite}
                        active={state.turn === "w"}
                      />
                    </div>
                    {/* Center: board */}
                    <div className="flex items-center justify-center">
                      <div className="board-frame w-full">
                        <ChessBoard
                          state={state}
                          selected={selected}
                          onSelect={setSelected}
                          onMove={handleMove}
                          showCoords={settings.showCoords}
                          showLastMove={settings.showLastMove}
                          skin={settings.skin}
                          disabled={state.turn !== "w" || status.kind !== "ongoing"}
                        />
                      </div>
                    </div>
                    {/* Right: player 2 + actions (desktop only) */}
                    <div className="desktop-panel hidden md:flex flex-col gap-3">
                      <PlayerCard
                        name={t("ai", lang)}
                        color="b"
                        score={blackScore}
                        captured={caps.byBlack}
                        active={state.turn === "b"}
                      />
                      <div className="flex flex-col gap-2 mt-2">
                        <ActionButton onClick={() => inputRef.current.emit({ type: "undo" })} icon={<Undo2 size={16} />} label={t("undo", lang)} />
                        <ActionButton onClick={() => inputRef.current.emit({ type: "restart" })} icon={<RotateCcw size={16} />} label={t("restart", lang)} />
                        <ActionButton onClick={() => inputRef.current.emit({ type: "resign" })} icon={<Flag size={16} />} label={t("resign", lang)} />
                        <ActionButton onClick={() => inputRef.current.emit({ type: "rules" })} icon={<BookOpen size={16} />} label={t("rules", lang)} />
                        <ActionButton onClick={() => inputRef.current.emit({ type: "settings" })} icon={<SettingsIcon size={16} />} label={t("settings", lang)} />
                        <ActionButton onClick={() => inputRef.current.emit({ type: "exit" })} icon={<LogOut size={16} />} label={t("exit", lang)} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile bottom action bar */}
            <div className="mobile-action-bar md:hidden border-t border-white/5 px-2 py-2 flex justify-around">
              <IconAction onClick={() => inputRef.current.emit({ type: "undo" })} icon={<Undo2 size={20} />} label={t("undo", lang)} />
              <IconAction onClick={() => inputRef.current.emit({ type: "restart" })} icon={<RotateCcw size={20} />} label={t("restart", lang)} />
              <IconAction onClick={() => inputRef.current.emit({ type: "resign" })} icon={<Flag size={20} />} label={t("resign", lang)} />
              <IconAction onClick={() => inputRef.current.emit({ type: "settings" })} icon={<SettingsIcon size={20} />} label={t("settings", lang)} />
              <IconAction onClick={() => inputRef.current.emit({ type: "rules" })} icon={<BookOpen size={20} />} label={t("rules", lang)} />
              <IconAction onClick={() => inputRef.current.emit({ type: "exit" })} icon={<LogOut size={20} />} label={t("exit", lang)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings */}
      <SettingsModal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        value={settings}
        onChange={setSettings}
      />

      {/* Rules */}
      <Dialog open={rulesOpen} onOpenChange={setRulesOpen}>
        <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t("rules", lang)}</DialogTitle>
          </DialogHeader>
          <p className="leading-relaxed pt-2">{t("rulesBody", lang)}</p>
        </DialogContent>
      </Dialog>

      {/* Exit confirm */}
      <Dialog open={exitOpen} onOpenChange={setExitOpen}>
        <DialogContent className="sm:max-w-sm" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t("exit", lang)}</DialogTitle>
          </DialogHeader>
          <p className="pt-2">{t("exitConfirm", lang)}</p>
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="outline" onClick={() => setExitOpen(false)}>
              {t("cancel", lang)}
            </Button>
            <Button onClick={confirmExit}>{t("confirm", lang)}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Result */}
      <Dialog open={resultOpen} onOpenChange={setResultOpen}>
        <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
          <ResultCard
            lang={lang}
            status={status}
            resignedBy={resignedBy}
            whiteScore={whiteScore}
            blackScore={blackScore}
            onPlayAgain={() => {
              setResultOpen(false);
              startGame();
            }}
            onMainMenu={() => {
              setResultOpen(false);
              setScreen("home");
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---------- helpers / subcomponents ----------

function HomePrimaryButton({
  onClick,
  label,
  icon,
}: {
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className="rounded-xl py-5 px-4 flex flex-col items-center gap-2"
      style={{
        background:
          "linear-gradient(180deg, #1e3a8a 0%, #1e40af 100%)",
        color: "#fff",
        boxShadow: "0 10px 24px rgba(30,58,138,0.45)",
        border: "1px solid rgba(255,255,255,0.1)",
      }}
    >
      {icon}
      <span style={{ letterSpacing: 1 }}>{label}</span>
    </motion.button>
  );
}

function HomeSecondaryButton({
  onClick,
  label,
  icon,
}: {
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className="rounded-lg py-3 flex items-center justify-center gap-2"
      style={{
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.08)",
        color: "#e5e7eb",
      }}
    >
      {icon}
      <span>{label}</span>
    </motion.button>
  );
}

function ActionButton({
  onClick,
  icon,
  label,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-2 rounded-md"
      style={{
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {icon}
      <span>{label}</span>
    </motion.button>
  );
}

function IconAction({
  onClick,
  icon,
  label,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1 px-2 py-1 rounded-md active:scale-95 transition"
      style={{ color: "#cbd5e1" }}
    >
      {icon}
      <span style={{ fontSize: 11 }}>{label}</span>
    </button>
  );
}

function PlayerCard({
  name,
  color,
  score,
  captured,
  active,
  compact,
}: {
  name: string;
  color: "w" | "b";
  score: number;
  captured: string[];
  active: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className="rounded-xl p-3 flex-1 transition-all"
      style={{
        background: active ? "rgba(59,130,246,0.15)" : "rgba(255,255,255,0.04)",
        border: active
          ? "1px solid rgba(59,130,246,0.6)"
          : "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="rounded-full flex items-center justify-center"
          style={{
            width: compact ? 36 : 44,
            height: compact ? 36 : 44,
            background: color === "w" ? "#f1f5f9" : "#0f172a",
            color: color === "w" ? "#0f172a" : "#f1f5f9",
            border: "1px solid rgba(255,255,255,0.2)",
            fontSize: compact ? 20 : 24,
          }}
        >
          {color === "w" ? "♔" : "♚"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="truncate">{name}</div>
          <div className="opacity-60" style={{ fontSize: 12 }}>
            +{score}
          </div>
        </div>
        {active && (
          <span
            className="rounded-full"
            style={{
              width: 8,
              height: 8,
              background: "#3b82f6",
              boxShadow: "0 0 8px #3b82f6",
            }}
          />
        )}
      </div>
      {!compact && (
        <div className="flex flex-wrap gap-1 mt-2 min-h-[22px]">
          {captured.map((p, i) => (
            <CapturedPiece key={i} piece={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function readSettings(): Partial<Settings> {
  return gameStorage.getJSON<Partial<Settings>>("settings", {}, isPartialSettings);
}

function readSavedMatch():
  | { state: GameState; elapsed: number; mode: PlayMode; resignedBy: "w" | "b" | null }
  | null {
  const saved = gameStorage.getJSON<SavedMatch | null>("match", null, isSavedMatch);
  if (!saved) return null;
  const restored = restoreGameState(saved.state);
  if (!restored) return null;
  return {
    state: restored,
    elapsed: saved.elapsed,
    mode: saved.mode,
    resignedBy: saved.resignedBy,
  };
}

function isPartialSettings(value: unknown): value is Partial<Settings> {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Settings>;
  return (
    (candidate.sound === undefined || typeof candidate.sound === "boolean") &&
    (candidate.skin === undefined ||
      candidate.skin === "classic" ||
      candidate.skin === "ocean" ||
      candidate.skin === "rose") &&
    (candidate.showCoords === undefined || typeof candidate.showCoords === "boolean") &&
    (candidate.showLastMove === undefined ||
      typeof candidate.showLastMove === "boolean") &&
    (candidate.lang === undefined || candidate.lang === "zh" || candidate.lang === "en")
  );
}

function isSavedMatch(value: unknown): value is SavedMatch {
  if (!value || typeof value !== "object") return false;
  const candidate = value as SavedMatch;
  return (
    typeof candidate.elapsed === "number" &&
    (candidate.mode === "solo" || candidate.mode === "online") &&
    (candidate.resignedBy === null ||
      candidate.resignedBy === "w" ||
      candidate.resignedBy === "b")
  );
}

function reportResultOnce(
  status: ReturnType<typeof gameStatus>,
  resignedBy: "w" | "b" | null,
  whiteScore: number,
  blackScore: number,
  sent: MutableRefObject<boolean>,
) {
  if (sent.current) return;
  sent.current = true;

  if (resignedBy) {
    GameSDK.gameEnd(whiteScore - blackScore, resignedBy === "w" ? "lose" : "win");
    return;
  }

  if (status.kind === "checkmate") {
    GameSDK.gameEnd(
      whiteScore - blackScore,
      status.winner === "w" ? "win" : "lose",
    );
    return;
  }

  GameSDK.gameEnd(whiteScore - blackScore, "draw");
}

function ResultCard({
  lang,
  status,
  resignedBy,
  whiteScore,
  blackScore,
  onPlayAgain,
  onMainMenu,
}: {
  lang: Lang;
  status: ReturnType<typeof gameStatus>;
  resignedBy: "w" | "b" | null;
  whiteScore: number;
  blackScore: number;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}) {
  let isDraw = false;
  let winnerName = "";
  let icon = <Crown size={56} className="text-yellow-300" />;

  if (resignedBy) {
    winnerName = resignedBy === "w" ? t("ai", lang) : t("you", lang);
  } else if (status.kind === "checkmate") {
    winnerName = status.winner === "w" ? t("you", lang) : t("ai", lang);
  } else if (status.kind === "stalemate" || status.kind === "draw") {
    isDraw = true;
    icon = <Handshake size={56} className="text-blue-300" />;
  } else {
    return null;
  }

  return (
    <motion.div
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col items-center gap-4 py-2"
    >
      <DialogHeader>
        <DialogTitle className="sr-only">Result</DialogTitle>
      </DialogHeader>
      {icon}
      {isDraw ? (
        <>
          <div style={{ fontSize: 22 }}>{t("draw", lang)}</div>
        </>
      ) : (
        <>
          <div style={{ fontSize: 22 }}>
            {winnerName} {t("winner", lang)}
          </div>
          <div className="opacity-70">
            {whiteScore} : {blackScore}
          </div>
        </>
      )}
      <div className="flex gap-3 pt-2 w-full">
        <Button className="flex-1" onClick={onPlayAgain}>
          {t("playAgain", lang)}
        </Button>
        <Button variant="outline" className="flex-1" onClick={onMainMenu}>
          {t("mainMenu", lang)}
        </Button>
      </div>
    </motion.div>
  );
}
