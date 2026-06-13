import { motion, AnimatePresence } from "motion/react";
import { GomokuPiece } from "./GomokuPiece";
import type { GameState, Square, Move } from "../gomoku/engine";
import { BOARD_SIZE, legalMoves } from "../gomoku/engine";

interface Props {
  state: GameState;
  selected: Square | null;
  onSelect: (sq: Square | null) => void;
  onMove: (from: Square | null, to: Square) => void;
  showCoords: boolean;
  showLastMove: boolean;
  skin: "classic" | "ocean" | "rose";
  disabled?: boolean;
  onExit?: () => void;
}

const SKINS = {
  classic: { light: "#f1e6c8", dark: "#a37a4a", border: "#3f2a14", line: "#8B4513" },
  ocean: { light: "#dbeafe", dark: "#1e4d8c", border: "#0b2545", line: "#0f2e5a" },
  rose: { light: "#fde2e4", dark: "#9d3b5c", border: "#3b0f1f", line: "#5a1b32" },
};

export function GomokuBoard({
  state,
  onMove,
  showCoords,
  showLastMove,
  skin,
  disabled,
}: Props) {
  const palette = SKINS[skin] || SKINS.classic;
  const lastMove: Move | undefined = state.history[state.history.length - 1];

  const handleClick = (r: number, c: number) => {
    if (disabled) return;
    if (state.board[r][c] === null) {
      onMove(null, { r, c });
    }
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        background: palette.light,
        borderRadius: 12,
        boxShadow: "0 18px 40px rgba(0,0,0,0.35), inset 0 0 0 2px rgba(255,255,255,0.06)",
        border: `6px solid ${palette.border}`,
      }}
    >
      <div style={{ paddingBottom: "100%" }} />
      <div
        style={{
          position: "absolute",
          top: 14,
          bottom: 14,
          left: 14,
          right: 14,
        }}
      >
        {/* Draw lines */}
        {Array.from({ length: BOARD_SIZE }).map((_, i) => (
          <div
            key={`hline-${i}`}
            style={{
              position: "absolute",
              background: palette.line,
              top: `${(i / (BOARD_SIZE - 1)) * 100}%`,
              left: 0,
              right: 0,
              height: 2,
              transform: "translateY(-50%)",
            }}
          />
        ))}
        {Array.from({ length: BOARD_SIZE }).map((_, i) => (
          <div
            key={`vline-${i}`}
            style={{
              position: "absolute",
              background: palette.line,
              left: `${(i / (BOARD_SIZE - 1)) * 100}%`,
              top: 0,
              bottom: 0,
              width: 2,
              transform: "translateX(-50%)",
            }}
          />
        ))}

        {/* Draw Stars */}
        {[[3, 3], [3, 11], [11, 3], [11, 11], [7, 7]].map(([r, c]) => (
          <div
            key={`star-${r}-${c}`}
            style={{
              position: "absolute",
              background: palette.line,
              borderRadius: "50%",
              width: 8,
              height: 8,
              top: `${(r / (BOARD_SIZE - 1)) * 100}%`,
              left: `${(c / (BOARD_SIZE - 1)) * 100}%`,
              transform: "translate(-50%, -50%)",
            }}
          />
        ))}

        {/* Draw Intersections */}
        {state.board.map((row, r) =>
          row.map((piece, c) => {
            const isLast = showLastMove && lastMove?.to.r === r && lastMove?.to.c === c;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleClick(r, c)}
                style={{
                  position: "absolute",
                  background: "transparent",
                  border: "none",
                  cursor: disabled || piece ? "default" : "pointer",
                  padding: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  outline: "none",
                  width: `${100 / (BOARD_SIZE - 1)}%`,
                  height: `${100 / (BOARD_SIZE - 1)}%`,
                  top: `${(r / (BOARD_SIZE - 1)) * 100}%`,
                  left: `${(c / (BOARD_SIZE - 1)) * 100}%`,
                  transform: "translate(-50%, -50%)",
                  zIndex: piece ? 10 : 1,
                }}
              >
                {/* Hover indicator */}
                {!piece && !disabled && (
                   <span
                      className="hover-indicator"
                      style={{
                          position: "absolute",
                          width: "50%",
                          height: "50%",
                          borderRadius: "50%",
                          background: "rgba(0,0,0,0.1)",
                          opacity: 0,
                          transition: "opacity 0.2s"
                      }}
                   />
                )}
                
                <AnimatePresence mode="wait">
                  {piece && (
                    <div style={{ position: "relative", width: "80%", height: "80%" }}>
                      <GomokuPiece piece={piece} size={"100%" as any} />
                      {isLast && (
                        <div style={{
                          position: "absolute",
                          top: "50%", left: "50%",
                          transform: "translate(-50%, -50%)",
                          width: 8, height: 8,
                          background: "#ef4444",
                          borderRadius: "50%"
                        }}/>
                      )}
                    </div>
                  )}
                </AnimatePresence>
              </button>
            );
          }),
        )}
      </div>
      <style>{`
         button:hover .hover-indicator { opacity: 1 !important; }
      `}</style>
    </div>
  );
}
