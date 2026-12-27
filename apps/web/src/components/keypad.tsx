import * as stylex from "@stylexjs/stylex";
import { Delete } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import type { Key } from "@/shared/keypad";
import { KEY_LABELS, KEYS, OPERATORS, pressKey } from "@/shared/keypad";
import { press } from "@/styles/press";
import { colors, fonts, text } from "@/styles/tokens.stylex";

/** Digits and math, with Save under the thumb. */
export function Keypad({
  canSave,
  onChange,
  onSave,
  saving,
  value,
}: {
  canSave: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  saving: boolean;
  value: string;
}) {
  const button = (key: Key) => (
    <button
      aria-label={KEY_LABELS[key]}
      key={key}
      onClick={() => onChange(pressKey(value, key))}
      type="button"
      {...stylex.props(
        styles.key,
        press.scale,
        OPERATORS.some((op) => op === key) && styles.operator,
        key === "back" && styles.plain
      )}
    >
      {key === "back" ? <Delete aria-hidden size={24} /> : <span>{key}</span>}
    </button>
  );
  return (
    <div {...stylex.props(styles.keypad)}>
      {OPERATORS.map(button)}
      {KEYS.map(button)}
      <button
        aria-busy={saving || undefined}
        disabled={!canSave || saving}
        onClick={onSave}
        type="button"
        {...stylex.props(
          styles.key,
          press.scale,
          styles.save,
          canSave ? styles.ready : styles.waiting
        )}
      >
        {saving ? <Spinner size={22} /> : "Save"}
      </button>
    </div>
  );
}

const styles = stylex.create({
  key: {
    alignItems: "center",
    backgroundColor: { ":active": colors.muted, default: colors.card },
    borderRadius: 14,
    borderStyle: "none",
    color: colors.foreground,
    cursor: { ":disabled": "default", default: "pointer" },
    display: "flex",
    fontFamily: fonts.numeric,
    fontSize: 26,
    fontWeight: 500,
    height: 54,
    justifyContent: "center",
    outlineColor: colors.ring,
    outlineOffset: -2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    padding: 0,
    userSelect: "none",
  },
  keypad: {
    display: "grid",
    gap: 6,
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  },
  operator: {
    backgroundColor: { ":active": colors.muted, default: "transparent" },
    color: colors.mutedForeground,
    height: 40,
  },
  plain: {
    backgroundColor: { ":active": colors.muted, default: "transparent" },
  },
  ready: {
    backgroundColor: {
      ":active": `color-mix(in srgb, ${colors.accent} 85%, ${colors.foreground})`,
      default: colors.accent,
    },
    color: colors.accentForeground,
  },
  save: {
    fontFamily: fonts.sans,
    fontSize: text.bodySize,
    fontWeight: 600,
    gridColumn: 4,
    gridRow: "3 / span 3",
    height: "auto",
    // Turns green once there's enough to save.
    transitionDuration: "150ms",
  },
  waiting: {
    backgroundColor: colors.muted,
    color: colors.mutedForeground,
  },
});
