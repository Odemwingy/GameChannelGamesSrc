import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { t, type Lang } from "../gomoku/i18n";

export interface Settings {
  sound: boolean;
  skin: "classic" | "ocean" | "rose";
  showCoords: boolean;
  showLastMove: boolean;
  lang: Lang;
}

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  value: Settings;
  onChange: (next: Settings) => void;
}

const SKINS: Settings["skin"][] = ["classic", "ocean", "rose"];
const SKIN_COLORS = {
  classic: ["#f1e6c8", "#a37a4a"],
  ocean: ["#dbeafe", "#1e4d8c"],
  rose: ["#fde2e4", "#9d3b5c"],
};

export function SettingsModal({ open, onOpenChange, value, onChange }: Props) {
  const lang = value.lang;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t("settings", lang)}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 pt-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="sound">{t("sound", lang)}</Label>
            <Switch
              id="sound"
              checked={value.sound}
              onCheckedChange={(v) => onChange({ ...value, sound: v })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("boardSkin", lang)}</Label>
            <div className="flex gap-3">
              {SKINS.map((s) => (
                <button
                  key={s}
                  onClick={() => onChange({ ...value, skin: s })}
                  className="rounded-lg overflow-hidden transition-transform hover:scale-105 active:scale-95"
                  style={{
                    width: 64,
                    height: 64,
                    border:
                      value.skin === s
                        ? "3px solid #3b82f6"
                        : "3px solid transparent",
                    padding: 0,
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gridTemplateRows: "1fr 1fr",
                    }}
                  >
                    <div style={{ background: SKIN_COLORS[s][0] }} />
                    <div style={{ background: SKIN_COLORS[s][1] }} />
                    <div style={{ background: SKIN_COLORS[s][1] }} />
                    <div style={{ background: SKIN_COLORS[s][0] }} />
                  </div>
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="coords">{t("gridLines", lang)}</Label>
            <Switch
              id="coords"
              checked={value.showCoords}
              onCheckedChange={(v) => onChange({ ...value, showCoords: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="last">{t("lastMove", lang)}</Label>
            <Switch
              id="last"
              checked={value.showLastMove}
              onCheckedChange={(v) => onChange({ ...value, showLastMove: v })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("language", lang)}</Label>
            <div className="flex gap-2">
              {(["zh", "en"] as Lang[]).map((l) => (
                <button
                  key={l}
                  onClick={() => onChange({ ...value, lang: l })}
                  className="flex-1 rounded-md py-2 transition-all hover:scale-[1.02] active:scale-95"
                  style={{
                    background: value.lang === l ? "#3b82f6" : "transparent",
                    color: value.lang === l ? "#fff" : "inherit",
                    border:
                      value.lang === l
                        ? "1px solid #3b82f6"
                        : "1px solid rgba(120,120,140,0.3)",
                  }}
                >
                  {l === "zh" ? "中文" : "English"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
