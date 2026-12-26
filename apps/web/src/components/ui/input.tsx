import { Input as BaseInput } from "@base-ui/react/input";
import * as stylex from "@stylexjs/stylex";
import { X } from "lucide-react";
import { useRef } from "react";
import { colors, text } from "@/styles/tokens.stylex";
import { useFieldInvalid } from "./field";
import { IconButton } from "./icon-button";

export interface InputProps
  extends Omit<BaseInput.Props, "className" | "style"> {
  /** Leaves room for a sign before the text. */
  inset?: boolean;
  /** Defaults to the surrounding Field's `invalid`. */
  invalid?: boolean;
}

export function Input({ inset = false, invalid, ...props }: InputProps) {
  const fieldInvalid = useFieldInvalid();
  return (
    <BaseInput
      {...props}
      {...stylex.props(
        styles.control,
        inset && styles.inset,
        (invalid ?? fieldInvalid) && styles.invalid
      )}
    />
  );
}

/** A search field with a clear button while it has text. */
export function SearchInput({
  onValueChange,
  value,
  ...props
}: Omit<InputProps, "invalid" | "onValueChange" | "type" | "value"> & {
  onValueChange: (value: string) => void;
  value: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div {...stylex.props(styles.search)}>
      <BaseInput
        {...props}
        onValueChange={(next) => onValueChange(next)}
        ref={input}
        type="search"
        value={value}
        {...stylex.props(styles.control, styles.searchControl)}
      />
      {value ? (
        <span {...stylex.props(styles.clear)}>
          <IconButton
            icon={X}
            label="Clear search"
            onClick={() => {
              onValueChange("");
              input.current?.focus();
            }}
            size="sm"
          />
        </span>
      ) : null}
    </div>
  );
}

const styles = stylex.create({
  clear: {
    alignItems: "center",
    display: "flex",
    insetBlock: 0,
    insetInlineEnd: 2,
    position: "absolute",
  },
  control: {
    "::placeholder": { color: colors.mutedForeground },
    // Takes the surface it sits on: page, card, or sheet.
    backgroundColor: "transparent",
    borderColor: { ":focus": colors.ring, default: colors.input },
    borderRadius: 12,
    borderStyle: "solid",
    borderWidth: 1,
    color: colors.foreground,
    // 16 px keeps iOS Safari from zooming in on focus.
    fontSize: text.bodySize,
    lineHeight: text.bodyLine,
    minHeight: 44,
    opacity: { ":disabled": 0.5, default: 1 },
    outlineStyle: "none",
    paddingBlock: 4,
    paddingInline: 12,
    transitionDuration: "150ms",
    transitionProperty: "border-color",
    width: "100%",
  },
  inset: { paddingInlineStart: 28 },
  invalid: {
    borderColor: colors.destructive,
  },
  search: {
    position: "relative",
  },
  searchControl: {
    // Our clear button replaces WebKit's.
    "::-webkit-search-cancel-button": { appearance: "none" },
    paddingInlineEnd: 40,
  },
});
