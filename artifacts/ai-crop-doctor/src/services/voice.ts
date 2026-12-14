const base = import.meta.env.VITE_VOICE_API_URL as string | undefined;
const transcriptionBase = import.meta.env.VITE_TRANSCRIBE_API_URL as string | undefined;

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
  if (!base || !text.trim()) return null;
  try {
    const response = await fetch(`${base.replace(/\/+$/, '')}/speak`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'audio/*' },
      body: JSON.stringify({ text, language }),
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
