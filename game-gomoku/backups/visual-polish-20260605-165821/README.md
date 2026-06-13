# HTML5 Chess Responsive Game Template

This project is the recommended base for the reusable board-game example in this workspace.

## Why This Project

- `Opus4.7 HTML5 Chess Game Development` has real game state: chess rules, legal moves, capture tracking, undo, AI turns, result detection, settings, and i18n.
- `GPT5.5 游戏设计` is useful as a UI reference, but it is mostly a presentation shell with mock board state.
- `2048-master` is a compact classic single-player sample, but it does not match the board-game lifecycle needed for multiplayer-ready chess/card games.

## Current Template Focus

The layout now follows the standards from `board-game-starter.md` and `game-development.md`:

- Loading screen reports `ready` within the startup flow.
- Home screen exposes `单机游玩` and `联机游玩` directly.
- Rules, settings, exit confirmation, and result are centered dialogs.
- Gameplay uses a top status bar, square board, desktop side panels, and mobile stacked control bars.
- Settings persist locally and include sound, board skin, coordinates, last-move mark, and language.
- SDK hooks are present for `ready`, `gameAction`, `gameEnd`, and `exit`.

## 2048 Patterns Adopted

The template now borrows three durable patterns from `2048-master`:

- `src/app/core/game-input.ts`: a small event bus that normalizes UI buttons and keyboard shortcuts into game actions.
- `src/app/core/safe-storage.ts`: a namespaced storage wrapper with an in-memory fallback when `localStorage` is unavailable.
- `serializeGameState` / `restoreGameState` in `src/app/chess/engine.ts`: a clean game snapshot boundary for restoring unfinished games and preparing for reconnect/sync flows.

Keyboard shortcuts in the current shell:

- `u`: undo
- `r`: restart
- `f`: resign
- `?`: rules
- `,`: settings
- `Esc`: exit confirmation

## Responsive Layout Notes

The key responsive rules live in `src/styles/globals.css`.

- Desktop/wide landscape: three-column layout with player panel, board, and action panel.
- Portrait/mobile: player strip above the board and icon action bar below the board.
- Low-height landscape: hides the left player panel and keeps only a compact action panel so the board stays visible.
- The board frame is constrained with `aspect-ratio` through the `ChessBoard` component and viewport-aware `min(...)` sizing in CSS.

Verified viewports:

- `1280x720`: desktop three-column layout, no overflow.
- `390x844`: portrait mobile stacked layout, no overflow.
- `844x390`: low-height landscape compact layout, no overflow.

## Running

```bash
npm install
npm run dev -- --host 127.0.0.1
```

Production build:

```bash
npm run build
```

The dev server currently runs at `http://127.0.0.1:5173/` when port 5173 is free.

## Next Reuse Path

For another board game, keep `App.tsx`'s lifecycle and layout shell, then replace:

- `src/app/chess/engine.ts` with the target game's state machine.
- `ChessBoard.tsx` with the target board/table renderer.
- Rules text and piece/action labels in `src/app/chess/i18n.ts`.

For online play, replace the local online stub with lobby/match state, keep the SDK `gameAction` emission shape, and apply the server-side plugin validation model from the workspace docs.
