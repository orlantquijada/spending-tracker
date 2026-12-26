import { NativeTabs } from "expo-router/native-tabs";
import { useUnistyles } from "react-native-unistyles";

export default function TabsLayout() {
  const { theme } = useUnistyles();
  const { colors, typography } = theme;
  return (
    <NativeTabs
      backgroundColor={colors.card}
      iconColor={{
        default: colors.mutedForeground,
        selected: colors.accent,
      }}
      indicatorColor={colors.muted}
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
      <NativeTabs.Trigger name="transactions">
        <NativeTabs.Trigger.Label>Transactions</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="receipt_long" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
