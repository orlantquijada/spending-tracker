import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { MAX_NAME } from "@/shared/categories";
import { colors, layout, text } from "@/styles/tokens.stylex";

/** A name that renames on blur or Enter. A blank name, or a save that fails,
 * puts the old one back. */
export function RenameInput({
  name,
  onRename,
}: {
  name: string;
  onRename: (name: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(name);
  const save = async () => {
    const next = draft.trim();
    if (next === name || !next || !(await onRename(next))) {
      setDraft(name);
    }
  };
  return (
    <input
      aria-label={`Rename ${name}`}
      enterKeyHint="done"
      maxLength={MAX_NAME}
      onBlur={save}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      }}
      value={draft}
      {...stylex.props(styles.input)}
    />
  );
}

const styles = stylex.create({
  input: {
    backgroundColor: "transparent",
    borderRadius: layout.radius,
    borderStyle: "none",
    color: colors.foreground,
    flexGrow: 1,
    fontSize: text.bodySize,
    minHeight: 40,
    minWidth: 0,
    outlineColor: colors.ring,
    outlineOffset: 4,
    outlineStyle: { ":focus": "solid", default: "none" },
    outlineWidth: 2,
    padding: 0,
    textOverflow: "ellipsis",
  },
});
