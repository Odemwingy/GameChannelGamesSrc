export type Lang = "zh" | "en";

export const STRINGS = {
  appTitle: { zh: "国际象棋", en: "Chess" },
  loading: { zh: "加载中…", en: "Loading…" },
  solo: { zh: "单机游玩", en: "Solo" },
  online: { zh: "联机游玩", en: "Multiplayer" },
  rules: { zh: "规则", en: "Rules" },
  settings: { zh: "设置", en: "Settings" },
  exit: { zh: "退出", en: "Exit" },
  undo: { zh: "悔棋", en: "Undo" },
  restart: { zh: "重新开始", en: "Restart" },
  resign: { zh: "认输", en: "Resign" },
  playAgain: { zh: "再来一局", en: "Play Again" },
  mainMenu: { zh: "返回主页", en: "Main Menu" },
  returnHome: { zh: "返回主页", en: "Main Menu" },
  draw: { zh: "平局", en: "Draw" },
  sound: { zh: "落子音效", en: "Sound Effects" },
  boardSkin: { zh: "棋盘皮肤", en: "Board Skin" },
  gridLines: { zh: "行列辅助线", en: "Grid Lines" },
  lastMove: { zh: "最后落子标记", en: "Last Move Marker" },
  language: { zh: "语言", en: "Language" },
  back: { zh: "返回", en: "Back" },
  you: { zh: "你", en: "You" },
  ai: { zh: "电脑", en: "Computer" },
  whiteTurn: { zh: "白方走棋", en: "White to move" },
  blackTurn: { zh: "黑方走棋", en: "Black to move" },
  check: { zh: "将军！", en: "Check!" },
  checkmate: { zh: "将杀", en: "Checkmate" },
  stalemate: { zh: "逼和", en: "Stalemate" },
  winner: { zh: "", en: "" },
  onlineNote: { zh: "", en: "" },
  onlineStub: { zh: "", en: "" },
  exitConfirm: {
    zh: "确定要退出当前对局吗？",
    en: "Exit the current game?",
  },
  cancel: { zh: "取消", en: "Cancel" },
  confirm: { zh: "确定", en: "Confirm" },
  rulesBody: {
    zh: "国际象棋由两位玩家在 8×8 棋盘上对弈。轮流走棋，先将对方王将死者获胜。每种棋子有独特走法：王一步、后任意方向、车直线、象斜线、马'日'字、兵向前一格（首步可两格），到达对方底线升变。本应用支持王车易位、吃过路兵和将军判定。",
    en: "Two players take turns on an 8×8 board. Each piece moves uniquely: King one step, Queen any direction, Rook lines, Bishop diagonals, Knight L-shape, Pawn forward (two on first move) with diagonal capture. This build supports castling, en passant, promotion (auto-queen), and check / checkmate detection.",
  },
  whiteSide: { zh: "白方", en: "White" },
  blackSide: { zh: "黑方", en: "Black" },
  youWin: { zh: "你赢了！", en: "You Win!" },
  opponentWin: { zh: "对手获胜", en: "Opponent Wins" },
  opponent: { zh: "对手", en: "Opponent" },
  waitingForOpponent: { zh: "等待对手...", en: "Waiting for opponent..." },
  opponentReady: { zh: "对手已准备", en: "Opponent is ready!" },
  cancelWait: { zh: "取消等待", en: "Cancel" },
};

export function t(key: keyof typeof STRINGS, lang: Lang): string {
  return STRINGS[key][lang];
}

export function detectLang(): Lang {
  if (typeof navigator === "undefined") return "en";
  const l = navigator.language?.toLowerCase() ?? "en";
  return l.startsWith("zh") ? "zh" : "en";
}
