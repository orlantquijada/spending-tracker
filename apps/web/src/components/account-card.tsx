import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { AccountIcon } from "@/components/account-badge";
import { Text } from "@/components/ui/text";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { accountColor, cardDue } from "@/shared/accounts";
import { formatPeso } from "@/shared/format";
import { colors, layout, text } from "@/styles/tokens.stylex";

/** An account as a card of its color, with what a credit card needs next. */
export function AccountCard({ account }: { account: Account }) {
  const { _id: id, balance, card, color, name, type } = account;
  const navigate = useNavigate();
  const today = useToday();
  const due = card && cardDue(card, today);
  const money = formatPeso(balance);
  return (
    <button
      onClick={() => navigate({ params: { id }, to: "/accounts/$id" })}
      type="button"
      {...stylex.props(styles.card, styles.fill(accountColor(color)))}
    >
      <span {...stylex.props(styles.top)}>
        <AccountIcon size={20} type={type} />
        <span {...stylex.props(styles.name)}>{name}</span>
      </span>
      {due ? (
        <span
          {...stylex.props(
            styles.due,
            due.late && styles.late(accountColor(color))
          )}
        >
          {due.text}
        </span>
      ) : null}
      <span {...stylex.props(styles.money)}>
        <Text
          numeric
          tone="hero"
          // Longer than ₱999,999.99 needs the smaller size to fit.
          variant={money.length > 11 ? "body" : "heading"}
        >
          {money}
        </Text>
        {card ? (
          <Text numeric tone="hero" variant="caption">
            {formatPeso(card.available)} available
          </Text>
        ) : null}
      </span>
    </button>
  );
}

export const accountGrid = stylex.create({
  grid: {
    display: "grid",
    gap: layout.spaceSmall,
    // One column on the narrowest phones, so long amounts fit.
    gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
  },
});

const styles = stylex.create({
  card: {
    borderRadius: layout.radiusTile,
    borderStyle: "none",
    color: colors.heroForeground,
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
    // One left over fills its row.
    gridColumn: { ":last-child:nth-child(odd)": "1 / -1", default: null },
    minHeight: 104,
    minWidth: 0,
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    padding: 14,
    textAlign: "start",
    touchAction: "manipulation",
    transform: { ":active": "scale(0.97)", default: "none" },
    transitionDuration: "140ms",
    transitionProperty: "transform",
    transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
  },
  due: { fontSize: text.captionSize, lineHeight: text.captionLine },
  fill: (backgroundColor: string) => ({ backgroundColor }),
  // Red wouldn't show on every color, so late ones turn inside out.
  late: (color: string) => ({
    alignSelf: "flex-start",
    backgroundColor: colors.heroForeground,
    borderRadius: 8,
    color,
    fontWeight: 600,
    paddingBlock: 2,
    paddingInline: 6,
  }),
  money: { display: "flex", flexDirection: "column", marginTop: "auto" },
  name: {
    display: "-webkit-box",
    fontSize: text.labelSize,
    fontWeight: 500,
    lineHeight: text.labelLine,
    minWidth: 0,
    overflow: "hidden",
    overflowWrap: "anywhere",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 2,
  },
  top: { alignItems: "flex-start", display: "flex", gap: 8 },
});
