import * as stylex from "@stylexjs/stylex";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { Text } from "@/components/ui/text";
import { useHiddenText } from "@/shared/hide-amounts";
import { ease } from "@/styles/motion.stylex";
import { stack } from "@/styles/stack";
import { colors, layout, text } from "@/styles/tokens.stylex";

/** The amount at the end of a row. */
export function RowEnd({ children }: { children: ReactNode }) {
  return <span {...stylex.props(styles.end)}>{children}</span>;
}

/** Rows on one card, with a line between them. */
export function List({ children }: { children: ReactNode }) {
  return <div {...stylex.props(styles.list)}>{children}</div>;
}

/** A list under a heading. */
export function ListGroup({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <section {...stylex.props(stack.small)}>
      <Text as="h2" variant="label">
        {title}
      </Text>
      <List>{children}</List>
    </section>
  );
}

/** A row that does something when tapped. */
export function Row({
  children,
  expanded,
  fadeIn = false,
  onClick,
}: {
  children: ReactNode;
  /** For a row that opens more under it. */
  expanded?: boolean;
  /** For a row that another row opens. */
  fadeIn?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      aria-expanded={expanded}
      onClick={onClick}
      type="button"
      {...stylex.props(styles.row, styles.button, fadeIn && styles.fadeIn)}
    >
      {children}
    </button>
  );
}

/** A row that only shows something, or holds its own controls. */
export function PlainRow({ children }: { children: ReactNode }) {
  return <div {...stylex.props(styles.row)}>{children}</div>;
}

/** The middle of a row: a title over a detail, cut off when too long. */
export function RowText({
  detail,
  late = false,
  title,
  wrap = false,
}: {
  detail?: ReactNode;
  /** Turns the detail red. */
  late?: boolean;
  title: ReactNode;
  /** Gives the title and the detail a second line each, for long ones. */
  wrap?: boolean;
}) {
  const shownDetail = useHiddenText(detail);
  const shownTitle = useHiddenText(title);
  return (
    <span {...stylex.props(styles.text)}>
      <span {...stylex.props(styles.line, wrap && styles.wrap)}>
        {shownTitle}
      </span>
      {detail ? (
        <span
          {...stylex.props(
            styles.line,
            styles.detail,
            wrap && styles.wrap,
            late && styles.late
          )}
        >
          {shownDetail}
        </span>
      ) : null}
    </span>
  );
}

/** Rows that stay folded away until someone opens them. */
export function Folded({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <List>
      <Row expanded={open} onClick={() => setOpen(!open)}>
        <RowText title={title} />
        <ChevronDown
          aria-hidden
          size={18}
          {...stylex.props(open && styles.flipped)}
        />
      </Row>
      {open ? children : null}
    </List>
  );
}

const HOVER = "@media (hover: hover)";

const fade = stylex.keyframes({ from: { opacity: 0 } });

const styles = stylex.create({
  flipped: { transform: "rotate(180deg)" },
  button: {
    backgroundColor: {
      ":active": colors.muted,
      ":hover": { default: null, [HOVER]: colors.muted },
      default: "transparent",
    },
    cursor: "pointer",
    outlineColor: colors.ring,
    outlineOffset: -2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
  },
  detail: {
    color: colors.mutedForeground,
    fontSize: text.smallSize,
    lineHeight: text.smallLine,
  },
  fadeIn: {
    animationDuration: "150ms",
    animationName: fade,
    animationTimingFunction: ease.out,
  },
  end: {
    alignItems: "flex-end",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
  },
  late: { color: colors.destructive },
  line: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  list: {
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  row: {
    alignItems: "center",
    borderStyle: "none",
    borderTopColor: colors.border,
    borderTopStyle: { ":first-child": "none", default: "solid" },
    borderTopWidth: 1,
    color: colors.foreground,
    display: "flex",
    gap: 12,
    minHeight: 60,
    paddingBlock: 10,
    paddingInline: layout.spaceMedium,
    textAlign: "start",
    width: "100%",
  },
  text: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
  },
  wrap: {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 2,
    whiteSpace: "normal",
  },
});
