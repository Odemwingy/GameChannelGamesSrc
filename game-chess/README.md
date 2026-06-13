# Sample Game - Chess

示例游戏-国际象棋 is a responsive HTML5 chess sample game for future board-game development. It is designed as a reusable template with a clear lifecycle, offline play, settings, SDK hooks, and strong landscape/portrait layout support.

## Features

- Loading, home, gameplay, settings/rules dialogs, exit confirmation, and result dialog.
- Home screen exposes `单机游玩` and `联机游玩` directly.
- Local chess state with legal moves, castling, en passant, auto-queen promotion, check/checkmate/stalemate, undo, AI turn, captured pieces, and result reporting.
- Responsive shell: desktop side panels, portrait mobile top/bottom bars, and compact low-height landscape layout.
- Local settings for sound, board skin, coordinates, last-move marker, and language.
- SDK bridge events: `ready`, `gameAction`, `gameEnd`, and `exit`.
- 2048-inspired event bus, safe storage wrapper, and serializable game-state snapshot boundary.

## Project Structure

```text
src/
  app/
    App.tsx                    # App lifecycle, screens, layout, and game orchestration
    chess/
      engine.ts                # Chess rules, state transitions, snapshots, simple AI
      i18n.ts                  # Chinese / English strings
    components/
      ChessBoard.tsx           # Board renderer and square interaction
      ChessPiece.tsx           # Piece renderer
      SettingsModal.tsx        # Settings dialog
      ui/                      # Minimal local UI primitives used by this sample
    integrations/
      game-sdk.ts              # Iframe postMessage SDK bridge
    shared/
      game-input.ts            # UI/keyboard action event bus
      safe-storage.ts          # Namespaced storage with memory fallback
  styles/
    globals.css                # Responsive layout and visual system
    index.css                  # Style entrypoint
public/
  images/
    chess-bg-landscape.jpg
    chess-bg-portrait.jpg
```

## Keyboard Shortcuts

- `u`: undo
- `r`: restart
- `f`: resign
- `?`: rules
- `,`: settings
- `Esc`: exit confirmation

## Running

```bash
npm install
npm run dev -- --host 127.0.0.1
```

Production build:

```bash
npm run build
```

Audit:

```bash
npm audit --audit-level=moderate
```

## Verified Viewports

- `1280x720`: desktop three-column layout, no overflow.
- `390x844`: portrait mobile stacked layout, no overflow.
- `844x390`: low-height landscape compact layout, no overflow.

## Rollback Point

Before the visual polish pass, these files were backed up under `backups/visual-polish-20260605-165821/`:

- `src/app/App.tsx`
- `src/styles/globals.css`
- `README.md`

To revert that visual pass:

```bash
./backups/visual-polish-20260605-165821/restore.sh
npm run build
```

## Reuse Notes

For another board game, keep the app lifecycle, SDK bridge, input bus, storage wrapper, and responsive shell. Replace:

- `src/app/chess/engine.ts` with the target game's state machine.
- `src/app/components/ChessBoard.tsx` with the target board/table renderer.
- Labels and rules text in `src/app/chess/i18n.ts`.

For online play, replace the local online stub with lobby/match state, keep the SDK `gameAction` shape, and connect server-side validation or authoritative state as needed.
