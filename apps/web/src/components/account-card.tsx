import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { AccountIcon } from "@/components/account-badge";
import { Text } from "@/components/ui/text";
import { shadeOf } from "@/lib/category-color";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { cardDue } from "@/shared/accounts";
import { formatPeso } from "@/shared/format";
import { useHideMoney } from "@/shared/hide-amounts";
import { press } from "@/styles/press";
import { layout, text } from "@/styles/tokens.stylex";

/** An account as a card of its color, with what a credit card needs next. */
export function AccountCard({ account }: { account: Account }) {
  const { _id: id, balance, card, color, name, setAside, type } = account;
  const navigate = useNavigate();
  const today = useToday();
  const due = card && cardDue(card, today);
  const hide = useHideMoney();
  const money = hide(formatPeso(balance));
  const fill = shadeOf("card", color);
  const ink = shadeOf("ink", color);
  return (
    <button
      onClick={() => navigate({ params: { id }, to: "/accounts/$id" })}
      type="button"
      {...stylex.props(styles.card, press.scale, styles.fill(fill, ink))}
    >
      <span {...stylex.props(styles.top)}>
        <AccountIcon size={20} type={type} />
        <span {...stylex.props(styles.name)}>{name}</span>
      </span>
      {due ? (
        <span {...stylex.props(styles.due, due.late && styles.late(ink, fill))}>
          {hide(due.text)}
        </span>
      ) : null}
      <span {...stylex.props(styles.money)}>
        <Text
          numeric
          tone="inherit"
          // Longer than ₱999,999.99 needs the smaller size to fit.
          variant={money.length > 11 ? "body" : "heading"}
        >
          {money}
        </Text>
        {card ? (
          <Text numeric tone="inherit" variant="caption">
            {formatPeso(card.available)} available
          </Text>
        ) : null}
        {setAside > 0 ? (
          <Text numeric tone="inherit" variant="caption">
            {formatPeso(setAside)} set aside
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
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
    // One left over fills its row.
    gridColumn: { ":last-child:nth-child(odd)": "1 / -1", default: null },
    minHeight: 104,
    minWidth: 0,
    padding: 14,
    textAlign: "start",
  },
  due: { fontSize: text.captionSize, lineHeight: text.captionLine },
  fill: (backgroundColor: string, color: string) => ({
    backgroundColor,
    color,
  }),
  // Red wouldn't show on every color, so late ones turn inside out.
  late: (backgroundColor: string, color: string) => ({
    alignSelf: "flex-start",
    backgroundColor,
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
