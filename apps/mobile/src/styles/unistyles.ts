import { StyleSheet } from "react-native-unistyles";
import { savedThemes } from "@/lib/accent";
import { getTheme, showTheme } from "@/lib/theme";
import type { themes } from "@/shared/tokens";

type AppThemes = typeof themes;

declare module "react-native-unistyles" {
  export interface UnistylesThemes extends AppThemes {}
}

StyleSheet.configure({
  settings: { adaptiveThemes: true },
  themes: savedThemes(),
});
showTheme(getTheme());
