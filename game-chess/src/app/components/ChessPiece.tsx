import { motion } from "motion/react";

const GLYPHS: Record<string, string> = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

interface Props {
  piece: string;
  size?: number;
}

export function ChessPiece({ piece, size = 48 }: Props) {
  const isWhite = piece === piece.toUpperCase();
  return (
    <motion.span
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
      style={{
        fontSize: size,
        lineHeight: 1,
        color: isWhite ? "#f8fafc" : "#0f172a",
        textShadow: isWhite
          ? "0 1px 0 #1e293b, 0 0 2px #1e293b, 0 2px 6px rgba(0,0,0,0.45)"
          : "0 1px 0 #f1f5f9, 0 0 1px #f8fafc, 0 2px 6px rgba(0,0,0,0.35)",
        userSelect: "none",
        pointerEvents: "none",
        display: "inline-block",
      }}
    >
      {GLYPHS[piece]}
    </motion.span>
  );
}

export function CapturedPiece({ piece }: { piece: string }) {
  const isWhite = piece === piece.toUpperCase();
  return (
    <span
      style={{
        fontSize: 18,
        lineHeight: 1,
        color: isWhite ? "#f8fafc" : "#0f172a",
        textShadow: isWhite
          ? "0 0 1px #1e293b"
          : "0 0 1px #f8fafc",
      }}
    >
      {GLYPHS[piece]}
    </span>
  );
}
