import { Platform } from "react-native";

/**
 * Web only (prompts/13): keeps a Modal's sheet inside the app's centred phone-width column.
 * A Modal renders outside the root layout's column, so sheets add this to their container.
 */
export const webColumn = Platform.OS === "web" ? "w-full max-w-app self-center" : "";
