export const COMMODITY_OPTIONS = [
  'Indonesian Nutmeg (Biji Pala)',
  'Mace (Fuli / Bunga Pala)',
  'Zanzibar Cloves (Cengkeh)',
  'Cassia Vera Cinnamon (Kayu Manis)',
] as const;

export const GRADE_OPTIONS = [
  'Grade A (Premium)',
  'Grade B (Standard)',
  'Grade FAQ (Market Quality)',
] as const;

export const SAMPLE_WEIGHT_OPTIONS = [
  '250 gram (Micro-Sample Kit)',
  '500 gram (Standard Evaluation Kit)',
  '1000 gram (1 kg Comparative Box)',
  '2000 gram (2 kg Pilot Lot)',
] as const;

export const SAMPLE_STATUS_OPTIONS = [
  'Pending Review',
  'Shipped / Dispatched',
  'Delivered',
] as const;

export type SampleStatus = (typeof SAMPLE_STATUS_OPTIONS)[number];

/**
 * Extracts sample weight in grams from standard sample kit labels
 * (e.g. "500 gram (Standard Evaluation Kit)" -> 500).
 */
export function parseWeightGrams(sampleWeight: string): number {
  const normalized = sampleWeight.toLowerCase();
  const gramMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:gram|g)\b/);
  if (gramMatch) {
    return Math.round(parseFloat(gramMatch[1]));
  }
  const kgMatch = normalized.match(/(\d+(?:\.\d+)?)\s*kg\b/);
  if (kgMatch) {
    return Math.round(parseFloat(kgMatch[1]) * 1000);
  }
  return 500;
}

