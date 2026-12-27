import { NativeTabs } from "expo-router/native-tabs";
import { useUnistyles } from "react-native-unistyles";
import { useToday } from "@/lib/use-today";
import { useTodos } from "@/shared/use-todos";

export default function TabsLayout() {
  const { theme } = useUnistyles();
  const { colors, typography } = theme;
  const waiting = useTodos(useToday())?.length ?? 0;
  return (
    <NativeTabs
      backgroundColor={colors.card}
      badgeBackgroundColor={colors.destructive}
      badgeTextColor={colors.destructiveForeground}
      iconColor={{
        default: colors.mutedForeground,
        selected: colors.accent,
      }}
      indicatorColor={`${colors.accent}24`}
      labelStyle={{
        default: {
          color: colors.mutedForeground,
          fontFamily: typography.semibold,
        },
        selected: { color: colors.accent, fontFamily: typography.semibold },
      }}
      labelVisibilityMode="labeled"
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="accounts">
        <NativeTabs.Trigger.Label>Accounts</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="account_balance_wallet" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="to-do">
        <NativeTabs.Trigger.Label>To do</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="checklist" />
        <NativeTabs.Trigger.Badge hidden={waiting === 0}>
          {/* `hidden` does nothing while there is text. */}
          {waiting > 0 ? String(waiting) : ""}
        </NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="transactions">
        <NativeTabs.Trigger.Label>Transactions</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="receipt_long" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="stats">
        <NativeTabs.Trigger.Label>Stats</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="bar_chart" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
