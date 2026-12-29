/** The Web Speech API, as much of it as these pages use (lib.dom doesn't declare it). */
interface RecognitionResultEvent {
  readonly resultIndex: number;
  readonly results: ArrayLike<{ readonly isFinal: boolean; readonly 0: { readonly transcript: string } }>;
}
export interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  phrases?: unknown[];
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { readonly error: string; readonly message?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
interface RecognitionClass {
  new (): Recognition;
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>;
  install?: (o: { langs: string[]; processLocally: boolean }) => Promise<boolean>;
}
type PhraseClass = new (phrase: string, boost: number) => unknown;

export const speechWindow = window as unknown as {
  SpeechRecognition?: RecognitionClass;
  webkitSpeechRecognition?: RecognitionClass;
  SpeechRecognitionPhrase?: PhraseClass;
} /* cast: optional browser globals, checked before use (ADR-0071) */;
export const recognitionHere = (): RecognitionClass | undefined => speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
export const LANG = "en-US";
