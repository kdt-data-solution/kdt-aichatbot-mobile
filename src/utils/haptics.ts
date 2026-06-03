// Thin semantic wrapper around `expo-haptics` so screens don't have to know
// which underlying API call (impactAsync vs notificationAsync vs selectionAsync)
// maps to which gesture. Each export is a fire-and-forget Promise — failures
// are swallowed because haptics are a polish bonus, never required.
//
//   import { haptic } from '../utils/haptics';
//   haptic.tap();                 // light "you tapped a button" buzz
//   haptic.add();                 // medium "added to cart / claim added"
//   haptic.success();             // success double-tap (payment confirmed)
//   haptic.warning();             // warning double-tap (validation error)
//   haptic.error();               // sharp error buzz (network failure)
import * as Haptics from 'expo-haptics';

function safe(fn: () => Promise<unknown>) {
    fn().catch(() => { /* silent — haptics are best-effort */ });
}

export const haptic = {
    /** Subtle tap — generic button press. */
    tap()     { safe(() => Haptics.selectionAsync()); },
    /** Medium impact — add-to-cart, claim added, chip selected. */
    add()     { safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)); },
    /** Heavy impact — destructive confirm tapped. */
    heavy()   { safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)); },
    /** Success double-tap — payment confirmed, order created. */
    success() { safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); },
    /** Warning double-tap — validation issue, missing field. */
    warning() { safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)); },
    /** Error buzz — API failed, network down. */
    error()   { safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)); },
};
