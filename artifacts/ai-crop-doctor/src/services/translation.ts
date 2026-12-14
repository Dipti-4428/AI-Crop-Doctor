import { translate, type Language } from '../i18n';

const translationEndpoint = (import.meta.env.VITE_TRANSLATION_API_URL || import.meta.env.VITE_VOICE_API_URL) as string | undefined;

// These are the languages with reviewed phrase-level translations in the local dictionary.
const locallyTranslatedLanguages = new Set<Language>([
  'en', 'hi', 'mr', 'bn', 'gu', 'ta', 'te', 'kn', 'ml', 'pa', 'or', 'as',
]);

const knownPhrases: Array<[RegExp, string]> = [
  [/tomato\s+(early\s+)?blight|early\s+blight/i, 'tomatoEarlyBlight'],
  [/brown\s+circular\s+spots?\s+on\s+leaves|brown\s+spots?\s+on\s+leaves/i, 'apiSymptomSpots'],
  [/yellowing\s+around\s+infected\s+areas/i, 'apiSymptomYellowing'],
  [/remove\s+severely\s+infected\s+leaves/i, 'apiTreatmentRemove'],
  [/avoid\s+overhead\s+watering/i, 'apiPreventionWater'],
];

export async function translateContent(value: string, language: Language): Promise<{ text: string; translated: boolean }> {
  if (language === 'en') return { text: value, translated: true };

  const normalized = value.replace(/[_-]+/g, ' ');
  const known = knownPhrases.find(([pattern]) => pattern.test(normalized));
  if (known && locallyTranslatedLanguages.has(language)) return { text: translate(language, known[1]), translated: true };

  if (translationEndpoint) {
    const base = translationEndpoint.replace(/\/+$/, '').replace(/\/(chat|speak|translate)$/, '');
    try {
      const response = await fetch(`${base}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: value, language, targetLanguage: language }),
      });
      if (response.ok) {
        const data = await response.json();
        const translated = data.translation ?? data.translatedText ?? data.text;
        if (typeof translated === 'string' && translated.trim() && (translated !== value || data.detectedSourceLanguage === language)) {
          return { text: translated.trim(), translated: true };
        }
      }
    } catch {
      // Never expose unlocalized backend text as a silent fallback.
    }
  }

  return { text: translate(language, 'translationUnavailable'), translated: false };
}

export async function localizeDiagnosisContent(
  content: { disease: string; symptoms: string[]; causes: string[]; treatment: string[]; prevention: string[] },
  language: Language,
) {
  const fields = await Promise.all([
    translateContent(content.disease, language),
    ...content.symptoms.map((value) => translateContent(value, language)),
    ...content.causes.map((value) => translateContent(value, language)),
    ...content.treatment.map((value) => translateContent(value, language)),
    ...content.prevention.map((value) => translateContent(value, language)),
  ]);

  const missing = fields.some((field) => !field.translated);
  if (missing) {
    return {
      disease: 'diagnosis',
      symptoms: [] as string[],
      causes: [] as string[],
      treatment: [] as string[],
      prevention: [] as string[],
      translationMissing: true,
    };
  }

  let index = 1;
  const next = (count: number) => {
    const values = fields.slice(index, index + count).map((field) => field.text);
    index += count;
    return values;
  };
  return {
    disease: fields[0].text,
    symptoms: next(content.symptoms.length),
    causes: next(content.causes.length),
    treatment: next(content.treatment.length),
    prevention: next(content.prevention.length),
    translationMissing: false,
  };
}