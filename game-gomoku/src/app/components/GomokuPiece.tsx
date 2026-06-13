import { motion } from "motion/react";

export function GomokuPiece({ piece, size }: { piece: "b" | "w" | string; size: number }) {
  if (piece !== "b" && piece !== "w") return null;

  const isBlack = piece === "b";

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: isBlack
          ? "radial-gradient(circle at 30% 30%, #555, #000)"
          : "radial-gradient(circle at 30% 30%, #fff, #ccc)",
        boxShadow: "2px 2px 5px rgba(0,0,0,0.5)",
      }}
    />
  );
}

export function CapturedPiece({ piece }: { piece: string }) {
  return null; // No captures in Gomoku
}
