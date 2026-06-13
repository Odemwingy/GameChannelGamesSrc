type Handler<T> = (payload: T) => void;

export type GameInputEvent =
  | { type: "undo" }
  | { type: "restart" }
  | { type: "resign" }
  | { type: "rules" }
  | { type: "settings" }
  | { type: "exit" };

const KEY_ACTIONS: Record<string, GameInputEvent["type"]> = {
  u: "undo",
  r: "restart",
  f: "resign",
  "?": "rules",
  ",": "settings",
  Escape: "exit",
};

export class GameInput {
  private handlers: Handler<GameInputEvent>[] = [];
  private cleanupFns: Array<() => void> = [];

  on(handler: Handler<GameInputEvent>) {
    this.handlers.push(handler);
    return () => {
      this.handlers = this.handlers.filter((h) => h !== handler);
    };
  }

  emit(event: GameInputEvent) {
    this.handlers.forEach((handler) => handler(event));
  }

  bindKeyboard(target: Document = document) {
    const onKeyDown = (event: KeyboardEvent) => {
      const hasModifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
      if (hasModifier) return;

      const action = KEY_ACTIONS[event.key];
      if (!action) return;

      event.preventDefault();
      this.emit({ type: action });
    };

    target.addEventListener("keydown", onKeyDown);
    const cleanup = () => target.removeEventListener("keydown", onKeyDown);
    this.cleanupFns.push(cleanup);
    return cleanup;
  }

  destroy() {
    this.cleanupFns.forEach((cleanup) => cleanup());
    this.cleanupFns = [];
    this.handlers = [];
  }
}
