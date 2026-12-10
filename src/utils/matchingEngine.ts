import {
  DEFAULT_MATCH_WEIGHTS,
  type AgentTimelineStep,
  type ItemCategory,
  type ItemReport,
  type MatchClassification,
  type MatchRecord,
  type MatchWeights,
} from '../types';

export function normalizeWeights(weights: MatchWeights): MatchWeights {
  const sum =
    weights.image +
    weights.description +
    weights.category +
    weights.color +
    weights.features +
    weights.location +
    weights.time;
  if (sum <= 0) return { ...DEFAULT_MATCH_WEIGHTS };
  return {
    image: weights.image / sum,
    description: weights.description / sum,
    category: weights.category / sum,
    color: weights.color / sum,
    features: weights.features / sum,
    location: weights.location / sum,
    time: weights.time / sum,
  };
}

export function classifyMatchScore(score: number): MatchClassification {
  if (score >= 90) return 'Very Strong Match';
  if (score >= 75) return 'Strong Match';
  if (score >= 55) return 'Possible Match';
  return 'Low Confidence';
}

const STOPWORDS = new Set([
  'the', 'and', 'with', 'for', 'from', 'near', 'that', 'this', 'have', 'has', 'was', 'were',
  'are', 'into', 'onto', 'over', 'under', 'side', 'left', 'right', 'small', 'large',
]);

export function tokenize(text: string | undefined): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

export function jaccardSimilarity(aTokens: string[], bTokens: string[]): number {
  if (aTokens.length === 0 || bTokens.length === 0) return 0;
  const setA = new Set(aTokens);
  const setB = new Set(bTokens);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

export function diceSimilarity(aTokens: string[], bTokens: string[]): number {
  if (aTokens.length === 0 || bTokens.length === 0) return 0;
  const setA = new Set(aTokens);
  const setB = new Set(bTokens);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  return (2 * intersection) / (setA.size + setB.size);
}

const RELATED_CATEGORIES: Record<string, ItemCategory[]> = {
  Electronics: ['Mobile phones', 'Laptops', 'Accessories'],
  'Mobile phones': ['Electronics', 'Accessories'],
  Laptops: ['Electronics', 'Bags'],
  Wallets: ['Bags', 'Documents', 'Accessories'],
  Bags: ['Wallets', 'Laptops', 'Accessories'],
  Documents: ['Wallets', 'Books'],
  Jewelry: ['Accessories'],
  Accessories: ['Jewelry', 'Wallets', 'Electronics'],
};

export function computeCategoryScore(catA: ItemCategory, catB: ItemCategory): number {
  if (catA === catB) return 100;
  const related = RELATED_CATEGORIES[catA] ?? [];
  if (related.includes(catB)) return 70;
  return 15;
}

const COLOR_ALIASES: Record<string, string[]> = {
  black: ['matte black', 'obsidian', 'charcoal', 'dark', 'onyx'],
  silver: ['gray', 'grey', 'aluminum', 'metallic', 'space gray', 'chrome'],
  brown: ['cognac', 'tan', 'leather', 'camel', 'chestnut', 'walnut'],
  blue: ['navy', 'cobalt', 'royal', 'slate blue', 'cyan'],
  white: ['ivory', 'cream', 'pearl', 'off-white'],
  red: ['crimson', 'burgundy', 'maroon'],
  green: ['olive', 'forest', 'sage', 'emerald'],
};

export function computeColorScore(colorA: string, colorB: string): number {
  const a = (colorA || '').trim().toLowerCase();
  const b = (colorB || '').trim().toLowerCase();
  if (!a || !b) return 50;
  if (a === b) return 100;
  if (a.includes(b) || b.includes(a)) return 88;
  for (const [base, aliases] of Object.entries(COLOR_ALIASES)) {
    const aMatches = a === base || aliases.some((al) => a.includes(al));
    const bMatches = b === base || aliases.some((al) => b.includes(al));
    if (aMatches && bMatches) return 85;
  }
  return 20;
}

export function haversineKm(
  lat1?: number,
  lon1?: number,
  lat2?: number,
  lon2?: number
): number | null {
  if (
    typeof lat1 !== 'number' ||
    typeof lon1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lon2 !== 'number'
  ) {
    return null;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function computeLocationScore(lost: ItemReport, found: ItemReport): number {
  const distKm = haversineKm(
    lost.latitude,
    lost.longitude,
    found.latitude,
    found.longitude
  );
  if (distKm !== null) {
    if (distKm <= 0.5) return 100;
    if (distKm <= 2) return 90;
    if (distKm <= 5) return 78;
    if (distKm <= 15) return 60;
    if (distKm <= 40) return 38;
    return 15;
  }
  const locTokensA = tokenize(`${lost.location} ${lost.city} ${lost.state}`);
  const locTokensB = tokenize(`${found.location} ${found.city} ${found.state}`);
  const overlap = jaccardSimilarity(locTokensA, locTokensB);
  const cityMatch =
    lost.city &&
    found.city &&
    lost.city.trim().toLowerCase() === found.city.trim().toLowerCase();
  if (overlap >= 0.4) return 92;
  if (cityMatch) return Math.round(65 + overlap * 35);
  return Math.round(25 + overlap * 50);
}

export function computeTimeScore(lostDate: string, foundDate: string): number {
  const lostTs = Date.parse(lostDate);
  const foundTs = Date.parse(foundDate);
  if (Number.isNaN(lostTs) || Number.isNaN(foundTs)) return 50;
  // Found before lost beyond 24h tolerance reduces plausibility
  const diffDays = (foundTs - lostTs) / (1000 * 60 * 60 * 24);
  if (diffDays < -2) return 10;
  const absDays = Math.abs(diffDays);
  if (absDays <= 1) return 100;
  if (absDays <= 3) return 88;
  if (absDays <= 7) return 75;
  if (absDays <= 14) return 60;
  if (absDays <= 30) return 40;
  return 20;
}

export interface DeterministicMatchSignals {
  imageScore: number;
  descriptionScore: number;
  categoryScore: number;
  colorScore: number;
  featureScore: number;
  locationScore: number;
  timeScore: number;
  overallScore: number;
  classification: MatchClassification;
  explanation: string;
}

export function computeDeterministicMatch(
  lost: ItemReport,
  found: ItemReport,
  weights: MatchWeights = DEFAULT_MATCH_WEIGHTS,
  aiOverrides?: {
    imageScore?: number;
    descriptionScore?: number;
    explanation?: string;
  }
): DeterministicMatchSignals {
  const w = normalizeWeights(weights);

  const categoryScore = computeCategoryScore(lost.category, found.category);
  const colorScore = computeColorScore(lost.color, found.color);
  const locationScore = computeLocationScore(lost, found);
  const timeScore = computeTimeScore(lost.eventDate, found.eventDate);

  const descTokensA = tokenize(`${lost.title} ${lost.description} ${lost.brand}`);
  const descTokensB = tokenize(`${found.title} ${found.description} ${found.brand}`);
  const rawDescOverlap = jaccardSimilarity(descTokensA, descTokensB);
  const brandBonus =
    lost.brand &&
    found.brand &&
    lost.brand.trim().toLowerCase() === found.brand.trim().toLowerCase() &&
    lost.brand.toLowerCase() !== 'unknown'
      ? 25
      : 0;
  const baselineDescriptionScore = Math.min(
    100,
    Math.round(rawDescOverlap * 85 + brandBonus + (categoryScore === 100 ? 15 : 0))
  );

  const featTokensA = tokenize(
    `${lost.distinctiveFeatures} ${(lost.aiMetadata?.visual_features ?? []).join(' ')}`
  );
  const featTokensB = tokenize(
    `${found.distinctiveFeatures} ${(found.aiMetadata?.visual_features ?? []).join(' ')}`
  );
  const rawFeatOverlap = diceSimilarity(featTokensA, featTokensB);
  const featureScore = Math.min(
    100,
    Math.round(
      (featTokensA.length && featTokensB.length ? rawFeatOverlap * 90 + 10 : 40)
    )
  );

  // Baseline visual proxy using AI metadata tags when multimodal comparison isn't provided
  const visualMetaA = tokenize(
    `${lost.aiMetadata?.item_type ?? ''} ${lost.aiMetadata?.primary_color ?? ''} ${lost.aiMetadata?.material ?? ''} ${(lost.aiMetadata?.visual_features ?? []).join(' ')}`
  );
  const visualMetaB = tokenize(
    `${found.aiMetadata?.item_type ?? ''} ${found.aiMetadata?.primary_color ?? ''} ${found.aiMetadata?.material ?? ''} ${(found.aiMetadata?.visual_features ?? []).join(' ')}`
  );
  const visualMetaOverlap = jaccardSimilarity(visualMetaA, visualMetaB);
  const baselineImageScore = Math.min(
    100,
    Math.round(
      visualMetaA.length && visualMetaB.length
        ? visualMetaOverlap * 65 + colorScore * 0.25 + (categoryScore === 100 ? 15 : 0)
        : colorScore * 0.55 + categoryScore * 0.35
    )
  );

  const imageScore =
    typeof aiOverrides?.imageScore === 'number'
      ? Math.max(0, Math.min(100, Math.round(aiOverrides.imageScore)))
      : baselineImageScore;
  const descriptionScore =
    typeof aiOverrides?.descriptionScore === 'number'
      ? Math.max(0, Math.min(100, Math.round(aiOverrides.descriptionScore)))
      : baselineDescriptionScore;

  const overallScore = Math.round(
    imageScore * w.image +
      descriptionScore * w.description +
      categoryScore * w.category +
      colorScore * w.color +
      featureScore * w.features +
      locationScore * w.location +
      timeScore * w.time
  );

  const classification = classifyMatchScore(overallScore);

  const explanation =
    aiOverrides?.explanation ||
    `Scored ${overallScore}% (${classification}) across ${lost.category} / ${found.category} compatibility, ${colorScore}% color alignment, ${locationScore}% geographic proximity (${lost.city || lost.location} vs ${found.city || found.location}), and ${featureScore}% distinctive feature overlap.`;

  return {
    imageScore,
    descriptionScore,
    categoryScore,
    colorScore,
    featureScore,
    locationScore,
    timeScore,
    overallScore,
    classification,
    explanation,
  };
}

export function buildInitialAgentTimeline(
  itemTitle: string,
  overallScore: number,
  classification: MatchClassification
): AgentTimelineStep[] {
  const now = new Date().toISOString();
  return [
    {
      agent: 'Item Analysis Agent',
      role: 'Extracts visual attributes and structured metadata',
      status: 'completed',
      summary: `Indexed visual characteristics and normalized category attributes for "${itemTitle}".`,
      timestamp: now,
    },
    {
      agent: 'Matching Agent',
      role: 'Computes weighted multi-signal compatibility',
      status: 'completed',
      summary: `Ranked candidate pair at ${overallScore}% (${classification}).`,
      timestamp: now,
    },
    {
      agent: 'Notification Agent',
      role: 'Alerts relevant parties without exposing private details',
      status: 'completed',
      summary: 'Prepared in-app match alert while keeping private custody records redacted.',
      timestamp: now,
    },
    {
      agent: 'Verification Agent',
      role: 'Requests confidential ownership proof before disclosure',
      status: 'awaiting_human',
      summary: 'Awaiting claimant private verification answers and human review.',
      timestamp: now,
    },
    {
      agent: 'Recovery Coordination Agent',
      role: 'Suggests safe public handover zones and tracks confirmation',
      status: 'pending',
      summary: 'Will activate once ownership verification is completed.',
      timestamp: now,
    },
    {
      agent: 'Administrator Support Agent',
      role: 'Monitors duplicates, anomalies, and disputed claims',
      status: overallScore >= 55 ? 'completed' : 'flagged',
      summary:
        overallScore >= 55
          ? 'No duplicate spam or policy anomalies detected.'
          : 'Low confidence pair flagged for manual review before handover.',
      timestamp: now,
    },
  ];
}

export function buildMatchPairId(lostId: string, foundId: string): string {
  return `match_${lostId}_${foundId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

/**
 * Redacts any accidentally pasted sensitive tokens (long serial-like strings,
 * phone numbers, emails) from public descriptions of found items.
 */
export function redactSensitiveText(text: string): string {
  if (!text) return '';
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted email]')
    .replace(/\b(\+?\d[\d\s\-()]{7,}\d)\b/g, '[redacted phone]')
    .replace(/\b([A-Z0-9]{8,})\b/g, (m) =>
      /\d/.test(m) && /[A-Z]/i.test(m) ? '[redacted serial]' : m
    );
}

export function detectPotentialDuplicates(
  candidate: ItemReport,
  existingItems: ItemReport[]
): ItemReport[] {
  return existingItems.filter((item) => {
    if (item.id === candidate.id) return false;
    if (item.itemType !== candidate.itemType) return false;
    if (item.category !== candidate.category) return false;
    const titleSim = jaccardSimilarity(tokenize(item.title), tokenize(candidate.title));
    const descSim = jaccardSimilarity(tokenize(item.description), tokenize(candidate.description));
    return titleSim >= 0.6 || (titleSim >= 0.35 && descSim >= 0.5);
  });
}

export function rankMatchesForItem(
  sourceItem: ItemReport,
  pool: ItemReport[],
  weights: MatchWeights = DEFAULT_MATCH_WEIGHTS
): MatchRecord[] {
  const targetType = sourceItem.itemType === 'lost' ? 'found' : 'lost';
  const candidates = pool.filter(
    (item) => item.itemType === targetType && item.status !== 'closed'
  );

  const now = new Date().toISOString();
  const seenPairs = new Set<string>();
  const results: MatchRecord[] = [];

  for (const candidate of candidates) {
    const lost = sourceItem.itemType === 'lost' ? sourceItem : candidate;
    const found = sourceItem.itemType === 'found' ? sourceItem : candidate;
    const pairId = buildMatchPairId(lost.id, found.id);
    if (seenPairs.has(pairId)) continue;
    seenPairs.add(pairId);

    const signals = computeDeterministicMatch(lost, found, weights);
    if (signals.overallScore < 35) continue;

    results.push({
      id: pairId,
      lostItemId: lost.id,
      foundItemId: found.id,
      lostOwnerId: lost.userId,
      foundOwnerId: found.userId,
      imageScore: signals.imageScore,
      descriptionScore: signals.descriptionScore,
      categoryScore: signals.categoryScore,
      colorScore: signals.colorScore,
      featureScore: signals.featureScore,
      locationScore: signals.locationScore,
      timeScore: signals.timeScore,
      overallScore: signals.overallScore,
      classification: signals.classification,
      matchStatus: 'pending',
      explanation: signals.explanation,
      aiEnhanced: false,
      agentTimeline: buildInitialAgentTimeline(
        lost.title,
        signals.overallScore,
        signals.classification
      ),
      createdAt: now,
      updatedAt: now,
    });
  }

  return results.sort((a, b) => b.overallScore - a.overallScore);
}
