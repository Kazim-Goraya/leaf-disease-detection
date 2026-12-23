import data from "@/data/metrics.json";

export type ClassMetric = { label: string; precision: number; recall: number; f1: number; support: number };

export const metrics = data as typeof data & { per_class: ClassMetric[]; confusion_matrix: number[][] };

/** Below this confidence the site says it is not sure (chosen from validation results, see About). */
export const LOW_CONFIDENCE = metrics.low_confidence_threshold;
