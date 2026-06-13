export type Player = "w" | "b"; // Black is 'b' (first), White is 'w'
export type Board = (Player | null)[][];
export type Square = { r: number; c: number };
export type Move = { from?: Square; to: Square; player: Player };

export type GameState = {
  turn: Player;
  board: Board;
  history: Move[];
  rematchRequests?: string[];
  p1Color?: "b" | "w";
};

export const BOARD_SIZE = 15;

export function initialState(): GameState {
  const board: Board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null));
  return {
    turn: "b", // Black starts in Gomoku
    board,
    history: [],
    rematchRequests: [],
    p1Color: "b",
  };
}

// In Gomoku, we only place pieces. The 'from' parameter is ignored.
export function makeMove(state: GameState, from: Square | null, to: Square): GameState | null {
  const status = gameStatus(state);
  if (status.kind !== "ongoing") return null;
  if (to.r < 0 || to.r >= BOARD_SIZE || to.c < 0 || to.c >= BOARD_SIZE) return null;
  if (state.board[to.r][to.c] !== null) return null;

  const newBoard = state.board.map(row => [...row]);
  newBoard[to.r][to.c] = state.turn;

  const move: Move = { to, player: state.turn };
  const newHistory = [...state.history, move];

  return {
    turn: state.turn === "b" ? "w" : "b",
    board: newBoard,
    history: newHistory,
  };
}

export function undoMove(state: GameState | null): GameState | null {
  if (!state || state.history.length === 0) return null;
  const newHistory = state.history.slice(0, -1);
  let newState = initialState();
  for (const move of newHistory) {
      const next = makeMove(newState, null, move.to);
      if (next) newState = next;
  }
  return newState;
}

function checkWin(board: Board, r: number, c: number, player: Player): boolean {
  const dirs = [
    [[0, 1], [0, -1]],   // horizontal
    [[1, 0], [-1, 0]],   // vertical
    [[1, 1], [-1, -1]],  // diagonal /
    [[1, -1], [-1, 1]],  // diagonal \
  ];

  for (const dir of dirs) {
    let count = 1;
    for (const [dr, dc] of dir) {
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === player) {
        count++;
        nr += dr;
        nc += dc;
      }
    }
    if (count >= 5) return true;
  }
  return false;
}

export function gameStatus(state: GameState): { kind: "ongoing" | "checkmate" | "stalemate" | "draw", winner?: Player, check?: boolean } {
  // Check if last move resulted in a win
  if (state.history.length > 0) {
      const lastMove = state.history[state.history.length - 1];
      if (checkWin(state.board, lastMove.to.r, lastMove.to.c, lastMove.player)) {
          return { kind: "checkmate", winner: lastMove.player }; // 'checkmate' mapped to win to match App.tsx
      }
  }

  // Draw if board is full
  if (state.history.length === BOARD_SIZE * BOARD_SIZE) {
      return { kind: "draw" };
  }

  return { kind: "ongoing" };
}

function evaluatePos(board: Board, r: number, c: number, player: Player): number {
  const dirs = [
    [[0, 1], [0, -1]],   // horizontal
    [[1, 0], [-1, 0]],   // vertical
    [[1, 1], [-1, -1]],  // diagonal /
    [[1, -1], [-1, 1]],  // diagonal \
  ];
  let score = 0;
  for (const dir of dirs) {
    let count = 1;
    let openEnds = 0;
    for (const [dr, dc] of dir) {
      let nr = r + dr;
      let nc = c + dc;
      let step = 0;
      while (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === player && step < 4) {
        count++;
        nr += dr;
        nc += dc;
        step++;
      }
      if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === null) {
        openEnds++;
      }
    }
    if (count >= 5) score += 100000;
    else if (count === 4) score += openEnds > 0 ? 10000 : 1000;
    else if (count === 3) score += openEnds === 2 ? 1000 : (openEnds === 1 ? 100 : 0);
    else if (count === 2) score += openEnds === 2 ? 100 : (openEnds === 1 ? 10 : 0);
    else if (count === 1) score += openEnds === 2 ? 10 : 0;
  }
  return score;
}

export function aiMove(state: GameState): { from?: Square, to: Square } | null {
  if (gameStatus(state).kind !== "ongoing") return null;

  // First move logic: play near center
  if (state.history.length === 0) return { to: { r: 7, c: 7 } };
  if (state.history.length === 1) {
    const firstMove = state.history[0].to;
    return { to: { r: firstMove.r + (firstMove.r > 7 ? -1 : 1), c: firstMove.c + (firstMove.c > 7 ? -1 : 1) } };
  }

  let bestScore = -1;
  let bestMoves: Square[] = [];
  const myColor = state.turn;
  const oppColor = myColor === "b" ? "w" : "b";

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (state.board[r][c] === null) {
        const myScore = evaluatePos(state.board, r, c, myColor);
        const oppScore = evaluatePos(state.board, r, c, oppColor);
        
        // Defensive/Offensive balance: block opponent threats aggressively
        let score = myScore + oppScore * 1.2; 
        
        // Must win if we can
        if (myScore >= 100000) score += 1000000;
        // Must block if opponent is about to win
        else if (oppScore >= 100000) score += 500000;

        // Add slight randomness to center distance to break ties naturally
        score += (7 - Math.abs(r - 7)) * 0.1 + (7 - Math.abs(c - 7)) * 0.1;

        if (score > bestScore) {
          bestScore = score;
          bestMoves = [{ r, c }];
        } else if (score === bestScore) {
          bestMoves.push({ r, c });
        }
      }
    }
  }

  if (bestMoves.length === 0) return null;
  const to = bestMoves[Math.floor(Math.random() * bestMoves.length)];
  return { to };
}

// Gomoku doesn't have captured pieces, but we return empty to satisfy App.tsx signature
export function capturedPieces(state: GameState): { byWhite: string[], byBlack: string[] } {
  return { byWhite: [], byBlack: [] };
}

// Piece value mapping (unused in Gomoku)
export function pieceValue(p: string): number {
  return 0;
}

export function serializeGameState(state: GameState): any {
  return state;
}

// Helper to provide valid points for board highlighting
export function legalMoves(state: GameState, selected: Square): Square[] {
  // In Gomoku, you can move anywhere empty. We don't really 'select' a piece to move.
  // This is kept for interface compatibility if needed.
  return [];
}
