import { motion, AnimatePresence } from "motion/react";
import { ChessPiece } from "./ChessPiece";
import type { GameState, Square, Move } from "../chess/engine";
import { legalMoves } from "../chess/engine";

interface Props {
  state: GameState;
  selected: Square | null;
  onSelect: (sq: Square | null) => void;
  onMove: (from: Square, to: Square) => void;
  showCoords: boolean;
  showLastMove: boolean;
  skin: "classic" | "ocean" | "rose";
  myColor?: "w" | "b";
  disabled?: boolean;
  onExit?: () => void;
}

const SKINS = {
  classic: { light: "#f1e6c8", dark: "#a37a4a", border: "#3f2a14" },
  ocean: { light: "#dbeafe", dark: "#1e4d8c", border: "#0b2545" },
  rose: { light: "#fde2e4", dark: "#9d3b5c", border: "#3b0f1f" },
};

export function ChessBoard({
  state,
  selected,
  onSelect,
  onMove,
  showCoords,
  showLastMove,
  skin,
  myColor = "w",
  disabled,
  onExit,
}: Props) {
  const palette = SKINS[skin];
  const targets: Square[] = selected ? legalMoves(state, selected) : [];
  const lastMove: Move | undefined = state.history[state.history.length - 1];

  const handleClick = (r: number, c: number) => {
    if (disabled) return;
    const piece = state.board[r][c];
    if (selected) {
      if (selected.r === r && selected.c === c) {
        onSelect(null);
        return;
      }
      if (targets.some((t) => t.r === r && t.c === c)) {
        onMove(selected, { r, c });
        return;
      }
      if (piece && (piece === piece.toUpperCase()) === (state.turn === "w")) {
        onSelect({ r, c });
        return;
      }
      onSelect(null);
    } else if (piece && (piece === piece.toUpperCase()) === (state.turn === "w")) {
      onSelect({ r, c });
    }
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        background: palette.border,
        borderRadius: 12,
        boxShadow: "0 18px 40px rgba(0,0,0,0.35), inset 0 0 0 2px rgba(255,255,255,0.06)",
      }}
    >
      <div style={{ paddingBottom: "100%" }} />
      <div
        style={{
          position: "absolute",
          top: showCoords ? 22 : 6,
          bottom: showCoords ? 22 : 6,
          left: showCoords ? 22 : 6,
          right: showCoords ? 22 : 6,
          display: "grid",
          gridTemplateColumns: "repeat(8, 1fr)",
          gridTemplateRows: "repeat(8, 1fr)",
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        {Array.from({ length: 8 }).map((_, rIndex) => {
          const r = myColor === "b" ? 7 - rIndex : rIndex;
          return Array.from({ length: 8 }).map((_, cIndex) => {
            const c = myColor === "b" ? 7 - cIndex : cIndex;
            const piece = state.board[r][c];
            const isLight = (r + c) % 2 === 0;
            const isSelected = selected?.r === r && selected?.c === c;
            const isTarget = targets.some((t) => t.r === r && t.c === c);
            const isCapture = isTarget && state.board[r][c];
            const isLast =
              showLastMove &&
              lastMove &&
              ((lastMove.from.r === r && lastMove.from.c === c) ||
                (lastMove.to.r === r && lastMove.to.c === c));
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleClick(r, c)}
                style={{
                  position: "relative",
                  background: isLight ? palette.light : palette.dark,
                  border: "none",
                  cursor: disabled ? "default" : "pointer",
                  padding: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  outline: "none",
                }}
              >
                {isLast && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: "rgba(250, 204, 21, 0.35)",
                      boxShadow: "inset 0 0 0 3px rgba(250,204,21,0.7)",
                    }}
                  />
                )}
                {isSelected && (
                  <span
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: "rgba(59,130,246,0.35)",
                      boxShadow: "inset 0 0 0 3px rgba(59,130,246,0.9)",
                    }}
                  />
                )}
                {isTarget && !isCapture && (
                  <span
                    style={{
                      position: "absolute",
                      width: "30%",
                      height: "30%",
                      borderRadius: "50%",
                      background: "rgba(15,23,42,0.35)",
                    }}
                  />
                )}
                {isTarget && isCapture && (
                  <span
                    style={{
                      position: "absolute",
                      inset: "8%",
                      borderRadius: "50%",
                      boxShadow: "inset 0 0 0 4px rgba(239,68,68,0.75)",
                    }}
                  />
                )}
                <AnimatePresence mode="wait">
                  {piece && (
                    <ChessPiece key={piece + r + "-" + c} piece={piece} size={36} />
                  )}
                </AnimatePresence>
                {showCoords && c === (myColor === "b" ? 7 : 0) && (
                  <span
                    style={{
                      position: "absolute",
                      left: 2,
                      top: 2,
                      fontSize: 10,
                      color: isLight ? palette.dark : palette.light,
                      opacity: 0.8,
                    }}
                  >
                    {8 - r}
                  </span>
                )}
                {showCoords && r === (myColor === "b" ? 0 : 7) && (
                  <span
                    style={{
                      position: "absolute",
                      right: 3,
                      bottom: 2,
                      fontSize: 10,
                      color: isLight ? palette.dark : palette.light,
                      opacity: 0.8,
                    }}
                  >
                    {"abcdefgh"[c]}
                  </span>
                )}
              </button>
            );
          });
        })}
      </div>
    </div>
  );
}
