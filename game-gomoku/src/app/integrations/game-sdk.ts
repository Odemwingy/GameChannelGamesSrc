export type GameResult = "win" | "lose" | "draw" | "completed";

export const GameSDK = {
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
          actionId: Math.random().toString(36).substring(2, 15),
          type,
          payload,
          clientTs: Date.now(),
        },
      },
      "*",
    );
  },

  gameEnd(score: number, result: GameResult) {
    if (typeof window === "undefined") return;
    window.parent?.postMessage({ event: "gameEnd", score, result }, "*");
  },

  exit() {
    if (typeof window === "undefined") return;
    window.parent?.postMessage({ event: "exit" }, "*");
  },
};
