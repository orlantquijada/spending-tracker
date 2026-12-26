import { StyleSheet } from "react-native-unistyles";
import { themes } from "@/shared/tokens";

type AppThemes = typeof themes;

declare module "react-native-unistyles" {
  export interface UnistylesThemes extends AppThemes {}
}

StyleSheet.configure({ settings: { adaptiveThemes: true }, themes });
