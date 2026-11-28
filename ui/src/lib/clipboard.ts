/** Copy text for Contact & Connect (prompts/14). `expo-clipboard` ships in Expo Go. */
import * as Clipboard from "expo-clipboard";

/** True when the text reached the clipboard (web can refuse without a user gesture). */
export async function copyText(text: string): Promise<boolean> {
  try {
    return await Clipboard.setStringAsync(text);
  } catch {
    return false;
  }
}
