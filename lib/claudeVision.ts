const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-opus-4-8';

// MVP is local-only per product spec (no backend yet), so this calls the Claude API
// directly from the device using an Expo public env var. That means the API key ships
// inside the app bundle. Fine for a personal/MVP build; move this call behind a thin
// server before any real distribution so the key isn't exposed client-side.
function getApiKey(): string {
  const key = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;
  if (!key) {
    throw new Error(
      'Missing EXPO_PUBLIC_ANTHROPIC_API_KEY. Set it in a .env file at the project root.'
    );
  }
  return key;
}

export interface ExtractedNutrition {
  serving_size: string | null;
  calories: number | null;
  added_sugar_g: number | null;
  added_sugar_pct_dv: number | null;
  sodium_mg: number | null;
  sodium_pct_dv: number | null;
  total_sugar_g: number | null;
}

export interface ExtractedLabel {
  product_name: string;
  ingredients: string[];
  nutrition: ExtractedNutrition | null;
  label_readable: boolean;
  notes: string | null;
}

const EXTRACTION_SCHEMA = {
  type: 'object',
  properties: {
    product_name: {
      type: 'string',
      description: 'Best guess at the product name from packaging, or "Unknown product" if not visible.',
    },
    ingredients: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Each ingredient as its own list entry, in the order printed, exactly as written on the label (keep parenthetical sub-ingredients as part of the entry that contains them).',
    },
    nutrition: {
      anyOf: [
        {
          type: 'object',
          properties: {
            serving_size: { type: ['string', 'null'] },
            calories: { type: ['number', 'null'] },
            added_sugar_g: { type: ['number', 'null'] },
            added_sugar_pct_dv: { type: ['number', 'null'] },
            sodium_mg: { type: ['number', 'null'] },
            sodium_pct_dv: { type: ['number', 'null'] },
            total_sugar_g: { type: ['number', 'null'] },
          },
          required: [
            'serving_size',
            'calories',
            'added_sugar_g',
            'added_sugar_pct_dv',
            'sodium_mg',
            'sodium_pct_dv',
            'total_sugar_g',
          ],
          additionalProperties: false,
        },
        { type: 'null' },
      ],
    },
    label_readable: {
      type: 'boolean',
      description: 'False if the ingredients list could not be reliably read from the photo.',
    },
    notes: {
      type: ['string', 'null'],
      description: 'Anything worth flagging about legibility, e.g. "nutrition panel out of frame".',
    },
  },
  required: ['product_name', 'ingredients', 'nutrition', 'label_readable', 'notes'],
  additionalProperties: false,
} as const;

const SYSTEM_PROMPT = `You extract structured data from photos of food, supplement, and personal care product labels for a health-tracking app. Read the ingredients list and nutrition facts panel exactly as printed. Do not infer, guess, or add ingredients that aren't visible. Do not make health claims or judgments — you are only extracting text into structured fields. If the photo doesn't clearly show an ingredients list, set label_readable to false and explain briefly in notes.`;

export async function extractLabelFromPhoto(base64Jpeg: string): Promise<ExtractedLabel> {
  const apiKey = getApiKey();

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      output_config: {
        format: { type: 'json_schema', schema: EXTRACTION_SCHEMA },
      },
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: 'image/jpeg', data: base64Jpeg },
            },
            {
              type: 'text',
              text: 'Extract the ingredients list and nutrition facts from this product label photo.',
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Claude API error ${response.status}: ${errText.slice(0, 300)}`);
  }

  const data = await response.json();

  if (data.stop_reason === 'refusal') {
    throw new Error('The scan was declined. Try a clearer photo of the label.');
  }

  const textBlock = (data.content ?? []).find((b: { type: string }) => b.type === 'text');
  if (!textBlock) {
    throw new Error('No extraction result returned.');
  }

  try {
    return JSON.parse(textBlock.text) as ExtractedLabel;
  } catch {
    throw new Error('Could not parse the label extraction result.');
  }
}
