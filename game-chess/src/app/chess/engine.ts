// Minimal chess engine: legal moves, check, checkmate, stalemate.
// Pieces use letters: P,N,B,R,Q,K. Uppercase = white, lowercase = black.

export type Color = "w" | "b";
export type Piece = string; // single char
export type Square = { r: number; c: number };
export type Board = (Piece | null)[][];

export interface GameState {
  board: Board;
  turn: Color;
  history: Move[];
  // castling rights
  castling: { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean };
  enPassant: Square | null;
  halfmove: number;
  rematchRequests?: string[];
  p1Color?: "w" | "b";
}

export interface Move {
  from: Square;
  to: Square;
  piece: Piece;
  captured: Piece | null;
  promotion?: Piece;
  isCastle?: "K" | "Q";
  isEnPassant?: boolean;
  prevState: {
    castling: GameState["castling"];
    enPassant: Square | null;
    halfmove: number;
  };
}

export interface GameSnapshot {
  board: Board;
  turn: Color;
  history: Move[];
  castling: GameState["castling"];
  enPassant: Square | null;
  halfmove: number;
}

export function colorOf(p: Piece | null): Color | null {
  if (!p) return null;
  return p === p.toUpperCase() ? "w" : "b";
}

export function initialState(): GameState {
  const b: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const back = ["R", "N", "B", "Q", "K", "B", "N", "R"];
  for (let c = 0; c < 8; c++) {
    b[0][c] = back[c].toLowerCase();
    b[1][c] = "p";
    b[6][c] = "P";
    b[7][c] = back[c];
  }
  return {
    board: b,
    turn: "w",
    history: [],
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfmove: 0,
    rematchRequests: [],
    p1Color: "w",
  };
}

export function serializeGameState(state: GameState): GameSnapshot {
  return cloneState(state);
}

export function restoreGameState(snapshot: unknown): GameState | null {
  if (!isGameSnapshot(snapshot)) return null;
  return cloneState(snapshot);
}

function isGameSnapshot(value: unknown): value is GameSnapshot {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<GameSnapshot>;
  return (
    isBoard(candidate.board) &&
    (candidate.turn === "w" || candidate.turn === "b") &&
    Array.isArray(candidate.history) &&
    isCastling(candidate.castling) &&
    (candidate.enPassant === null || isSquare(candidate.enPassant)) &&
    typeof candidate.halfmove === "number"
  );
}

function isBoard(value: unknown): value is Board {
  return (
    Array.isArray(value) &&
    value.length === 8 &&
    value.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 8 &&
        row.every((cell) => cell === null || typeof cell === "string"),
    )
  );
}

function isCastling(value: unknown): value is GameState["castling"] {
  if (!value || typeof value !== "object") return false;
  const candidate = value as GameState["castling"];
  return (
    typeof candidate.wK === "boolean" &&
    typeof candidate.wQ === "boolean" &&
    typeof candidate.bK === "boolean" &&
    typeof candidate.bQ === "boolean"
  );
}

function isSquare(value: unknown): value is Square {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Square;
  return (
    Number.isInteger(candidate.r) &&
    Number.isInteger(candidate.c) &&
    candidate.r >= 0 &&
    candidate.r < 8 &&
    candidate.c >= 0 &&
    candidate.c < 8
  );
}

const inBounds = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

function rayMoves(
  state: GameState,
  r: number,
  c: number,
  dirs: [number, number][],
): Square[] {
  const moves: Square[] = [];
  const me = colorOf(state.board[r][c]);
  for (const [dr, dc] of dirs) {
    let nr = r + dr,
      nc = c + dc;
    while (inBounds(nr, nc)) {
      const t = state.board[nr][nc];
      if (!t) moves.push({ r: nr, c: nc });
      else {
        if (colorOf(t) !== me) moves.push({ r: nr, c: nc });
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  return moves;
}

function pseudoMoves(state: GameState, r: number, c: number): Square[] {
  const p = state.board[r][c];
  if (!p) return [];
  const me = colorOf(p)!;
  const type = p.toUpperCase();
  const out: Square[] = [];
  if (type === "P") {
    const dir = me === "w" ? -1 : 1;
    const startRow = me === "w" ? 6 : 1;
    if (inBounds(r + dir, c) && !state.board[r + dir][c]) {
      out.push({ r: r + dir, c });
      if (r === startRow && !state.board[r + 2 * dir][c])
        out.push({ r: r + 2 * dir, c });
    }
    for (const dc of [-1, 1]) {
      const nr = r + dir,
        nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const t = state.board[nr][nc];
      if (t && colorOf(t) !== me) out.push({ r: nr, c: nc });
      if (
        state.enPassant &&
        state.enPassant.r === nr &&
        state.enPassant.c === nc
      )
        out.push({ r: nr, c: nc });
    }
  } else if (type === "N") {
    for (const [dr, dc] of [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ] as [number, number][]) {
      const nr = r + dr,
        nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const t = state.board[nr][nc];
      if (!t || colorOf(t) !== me) out.push({ r: nr, c: nc });
    }
  } else if (type === "B") {
    out.push(
      ...rayMoves(state, r, c, [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]),
    );
  } else if (type === "R") {
    out.push(
      ...rayMoves(state, r, c, [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]),
    );
  } else if (type === "Q") {
    out.push(
      ...rayMoves(state, r, c, [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]),
    );
  } else if (type === "K") {
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr,
          nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const t = state.board[nr][nc];
        if (!t || colorOf(t) !== me) out.push({ r: nr, c: nc });
      }
    // castling
    const row = me === "w" ? 7 : 0;
    if (r === row && c === 4 && !isInCheck(state, me)) {
      const cr = state.castling;
      const canK = me === "w" ? cr.wK : cr.bK;
      const canQ = me === "w" ? cr.wQ : cr.bQ;
      if (canK && !state.board[row][5] && !state.board[row][6]) {
        if (
          !squareAttacked(state, row, 5, me) &&
          !squareAttacked(state, row, 6, me)
        )
          out.push({ r: row, c: 6 });
      }
      if (
        canQ &&
        !state.board[row][1] &&
        !state.board[row][2] &&
        !state.board[row][3]
      ) {
        if (
          !squareAttacked(state, row, 3, me) &&
          !squareAttacked(state, row, 2, me)
        )
          out.push({ r: row, c: 2 });
      }
    }
  }
  return out;
}

function squareAttacked(
  state: GameState,
  r: number,
  c: number,
  me: Color,
): boolean {
  const enemy: Color = me === "w" ? "b" : "w";
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const p = state.board[i][j];
      if (!p || colorOf(p) !== enemy) continue;
      // For attack detection, pawn captures only
      if (p.toUpperCase() === "P") {
        const dir = enemy === "w" ? -1 : 1;
        if (i + dir === r && (j - 1 === c || j + 1 === c)) return true;
        continue;
      }
      if (p.toUpperCase() === "K") {
        if (Math.abs(i - r) <= 1 && Math.abs(j - c) <= 1 && !(i === r && j === c))
          return true;
        continue;
      }
      const moves = pseudoMoves(state, i, j);
      if (moves.some((m) => m.r === r && m.c === c)) return true;
    }
  return false;
}

function findKing(state: GameState, me: Color): Square | null {
  const k = me === "w" ? "K" : "k";
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) if (state.board[i][j] === k) return { r: i, c: j };
  return null;
}

export function isInCheck(state: GameState, me: Color): boolean {
  const k = findKing(state, me);
  if (!k) return false;
  return squareAttacked(state, k.r, k.c, me);
}

export function legalMoves(state: GameState, from: Square): Square[] {
  const p = state.board[from.r][from.c];
  if (!p) return [];
  const me = colorOf(p)!;
  if (me !== state.turn) return [];
  const candidates = pseudoMoves(state, from.r, from.c);
  return candidates.filter((to) => {
    const cloned = cloneState(state);
    applyMoveRaw(cloned, from, to);
    return !isInCheck(cloned, me);
  });
}

export function cloneState(s: GameState): GameState {
  return {
    board: s.board.map((row) => row.slice()),
    turn: s.turn,
    history: s.history.slice(),
    castling: { ...s.castling },
    enPassant: s.enPassant ? { ...s.enPassant } : null,
    halfmove: s.halfmove,
    ...(s.rematchRequests && { rematchRequests: s.rematchRequests.slice() }),
    ...(s.p1Color && { p1Color: s.p1Color }),
    ...((s as any)._players && { _players: (s as any)._players }),
  };
}

function applyMoveRaw(state: GameState, from: Square, to: Square): Move {
  const piece = state.board[from.r][from.c]!;
  const me = colorOf(piece)!;
  const type = piece.toUpperCase();
  let captured = state.board[to.r][to.c];
  const prevState = {
    castling: { ...state.castling },
    enPassant: state.enPassant ? { ...state.enPassant } : null,
    halfmove: state.halfmove,
  };
  let isCastle: "K" | "Q" | undefined;
  let isEnPassant = false;
  let promotion: Piece | undefined;

  // en passant capture
  if (
    type === "P" &&
    state.enPassant &&
    to.r === state.enPassant.r &&
    to.c === state.enPassant.c &&
    !captured
  ) {
    const capR = me === "w" ? to.r + 1 : to.r - 1;
    captured = state.board[capR][to.c];
    state.board[capR][to.c] = null;
    isEnPassant = true;
  }

  state.board[to.r][to.c] = piece;
  state.board[from.r][from.c] = null;

  // promotion (auto-queen)
  if (type === "P" && (to.r === 0 || to.r === 7)) {
    promotion = me === "w" ? "Q" : "q";
    state.board[to.r][to.c] = promotion;
  }

  // castling: move rook
  if (type === "K" && Math.abs(to.c - from.c) === 2) {
    const row = from.r;
    if (to.c === 6) {
      state.board[row][5] = state.board[row][7];
      state.board[row][7] = null;
      isCastle = "K";
    } else {
      state.board[row][3] = state.board[row][0];
      state.board[row][0] = null;
      isCastle = "Q";
    }
  }

  // update castling rights
  if (type === "K") {
    if (me === "w") {
      state.castling.wK = false;
      state.castling.wQ = false;
    } else {
      state.castling.bK = false;
      state.castling.bQ = false;
    }
  }
  if (type === "R") {
    if (me === "w" && from.r === 7 && from.c === 0) state.castling.wQ = false;
    if (me === "w" && from.r === 7 && from.c === 7) state.castling.wK = false;
    if (me === "b" && from.r === 0 && from.c === 0) state.castling.bQ = false;
    if (me === "b" && from.r === 0 && from.c === 7) state.castling.bK = false;
  }
  if (captured) {
    if (to.r === 7 && to.c === 0) state.castling.wQ = false;
    if (to.r === 7 && to.c === 7) state.castling.wK = false;
    if (to.r === 0 && to.c === 0) state.castling.bQ = false;
    if (to.r === 0 && to.c === 7) state.castling.bK = false;
  }

  // en passant target
  state.enPassant = null;
  if (type === "P" && Math.abs(to.r - from.r) === 2) {
    state.enPassant = { r: (from.r + to.r) / 2, c: from.c };
  }

  state.halfmove = type === "P" || captured ? 0 : state.halfmove + 1;
  state.turn = me === "w" ? "b" : "w";

  const move: Move = {
    from,
    to,
    piece,
    captured,
    promotion,
    isCastle,
    isEnPassant,
    prevState,
  };
  state.history.push(move);
  return move;
}

export function makeMove(state: GameState, from: Square, to: Square): GameState | null {
  const legal = legalMoves(state, from);
  if (!legal.some((m) => m.r === to.r && m.c === to.c)) return null;
  const next = cloneState(state);
  applyMoveRaw(next, from, to);
  return next;
}

export function undoMove(state: GameState): GameState | null {
  if (!state.history.length) return null;
  const next = cloneState(state);
  const move = next.history.pop()!;
  // restore captured
  next.board[move.from.r][move.from.c] = move.piece;
  next.board[move.to.r][move.to.c] = null;
  if (move.isEnPassant) {
    const me = colorOf(move.piece)!;
    const capR = me === "w" ? move.to.r + 1 : move.to.r - 1;
    next.board[capR][move.to.c] = move.captured;
  } else if (move.captured) {
    next.board[move.to.r][move.to.c] = move.captured;
  }
  if (move.isCastle) {
    const row = move.from.r;
    if (move.isCastle === "K") {
      next.board[row][7] = next.board[row][5];
      next.board[row][5] = null;
    } else {
      next.board[row][0] = next.board[row][3];
      next.board[row][3] = null;
    }
  }
  next.castling = move.prevState.castling;
  next.enPassant = move.prevState.enPassant;
  next.halfmove = move.prevState.halfmove;
  next.turn = colorOf(move.piece)!;
  return next;
}

export function allLegalMoves(
  state: GameState,
  me: Color,
): { from: Square; to: Square }[] {
  const out: { from: Square; to: Square }[] = [];
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const p = state.board[i][j];
      if (!p || colorOf(p) !== me) continue;
      const moves = legalMoves(state, { r: i, c: j });
      for (const to of moves) out.push({ from: { r: i, c: j }, to });
    }
  return out;
}

export type GameStatus =
  | { kind: "ongoing"; check: boolean }
  | { kind: "checkmate"; winner: Color }
  | { kind: "stalemate" }
  | { kind: "draw" };

export function gameStatus(state: GameState): GameStatus {
  const moves = allLegalMoves(state, state.turn);
  const inCheck = isInCheck(state, state.turn);
  if (moves.length === 0) {
    if (inCheck) return { kind: "checkmate", winner: state.turn === "w" ? "b" : "w" };
    return { kind: "stalemate" };
  }
  if (state.halfmove >= 100) return { kind: "draw" };
  return { kind: "ongoing", check: inCheck };
}

const VAL: Record<string, number> = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
export function pieceValue(p: Piece): number {
  return VAL[p.toUpperCase()] ?? 0;
}

// Simple AI: pick highest-value capture, else random move
export function aiMove(
  state: GameState,
): { from: Square; to: Square } | null {
  const moves = allLegalMoves(state, state.turn);
  if (!moves.length) return null;
  let best = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    const cap = state.board[m.to.r][m.to.c];
    let score = cap ? pieceValue(cap) * 10 : 0;
    // promotion bonus
    const piece = state.board[m.from.r][m.from.c]!;
    if (piece.toUpperCase() === "P" && (m.to.r === 0 || m.to.r === 7))
      score += 80;
    // center bonus
    const cx = 3.5, cy = 3.5;
    score += 1 - (Math.abs(m.to.r - cy) + Math.abs(m.to.c - cx)) / 7;
    score += Math.random() * 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function capturedPieces(state: GameState): { byWhite: Piece[]; byBlack: Piece[] } {
  const byWhite: Piece[] = [];
  const byBlack: Piece[] = [];
  for (const m of state.history) {
    if (!m.captured) continue;
    if (colorOf(m.piece) === "w") byWhite.push(m.captured);
    else byBlack.push(m.captured);
  }
  return { byWhite, byBlack };
}
