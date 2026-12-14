const base = import.meta.env.VITE_VOICE_API_URL as string | undefined;
const transcriptionBase = import.meta.env.VITE_TRANSCRIBE_API_URL as string | undefined;

// The app stores short language codes (for example, "mr"), while the
// Google Cloud Text-to-Speech service expects regional codes (for example,
// "mr-IN"). Keep this mapping in one place so voice playback uses the
// selected language instead of silently falling back to English.
const voiceLocale: Record<string, string> = {
  en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', bn: 'bn-IN', gu: 'gu-IN',
  ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN', ml: 'ml-IN', pa: 'pa-IN',
  or: 'or-IN', as: 'as-IN',
};

export const supportedVoiceLanguages = Object.keys(voiceLocale);

const toVoiceLocale = (language: string): string | null =>
  language.includes('-') ? language : (voiceLocale[language] ?? null);

export function voiceInputAvailable(): boolean {
  return typeof window !== 'undefined' && !!(
    (window as Window & { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition ||
    (window as Window & { SpeechRecognition?: unknown }).SpeechRecognition
  );
}

export async function transcribeAudio(audio: Blob, language: string): Promise<string | null> {
  if (!transcriptionBase) return null;
  const form = new FormData();
  form.append('audio', audio, 'speech.webm');
  form.append('language', language);
  try {
    const response = await fetch(`${transcriptionBase.replace(/\/+$/, '')}/transcribe`, {
      method: 'POST',
      body: form,
    });
    if (!response.ok) return null;
    const data = await response.json();
    return typeof data.text === 'string' && data.text.trim() ? data.text.trim() : null;
  } catch {
    return null;
  }
}

export async function getAdviceAudio(text: string, language: string): Promise<Blob | null> {
  const locale = toVoiceLocale(language);
  if (!base || !text.trim() || !locale) return null;
  try {
    const response = await fetch(`${base.replace(/\/+$/, '')}/speak`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'audio/*' },
      body: JSON.stringify({ text, language: locale }),
    });
    if (!response.ok) return null;
    const contentType = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (!contentType.startsWith('audio/')) return null;
    const audio = await response.blob();
    return audio.size ? audio : null;
  } catch {
    return null;
  }
}
