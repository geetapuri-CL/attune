import { ALLOW_HAPTIC_FEEDBACK } from "@/constants/appConstants";
import * as Haptics from "expo-haptics";

export function impactHaptics(
  type: "soft" | "light" | "medium" | "heavy" = "soft",
): void {
  if (!ALLOW_HAPTIC_FEEDBACK) return;

  if (type === "soft") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  } else if (type === "light") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } else if (type === "medium") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } else if (type === "heavy") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }
}

export function notificationHaptics(
  type: "success" | "error" | "warning" = "success",
): void {
  if (!ALLOW_HAPTIC_FEEDBACK) return;

  if (type === "success") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } else if (type === "error") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } else if (type === "warning") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }
}

export function selectionHaptic(): void {
  if (!ALLOW_HAPTIC_FEEDBACK) return;

  Haptics.selectionAsync();
}
