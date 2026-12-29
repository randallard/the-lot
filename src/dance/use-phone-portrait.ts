import { useMedia } from "./use-media";

/** Whether this is a phone held upright, kept up to date as it turns. */
export const usePhonePortrait = (): boolean => useMedia("(orientation: portrait) and (max-width: 700px)");
