import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyMatchScore,
  computeDeterministicMatch,
  detectPotentialDuplicates,
  normalizeWeights,
  rankMatchesForItem,
  redactSensitiveText,
} from './matchingEngine';
import { DEFAULT_MATCH_WEIGHTS, type ItemReport } from '../types';

const baseLost: ItemReport = {
  id: 'lost-1',
  userId: 'user-a',
  userDisplayName: 'Maya Chen',
  itemType: 'lost',
  title: 'Aether Wireless Over-Ear Headphones',
  description: 'Matte black over-ear wireless headphones with brushed silver hinges left near library study desk.',
  category: 'Electronics',
  color: 'Black',
  brand: 'Aether',
  distinctiveFeatures: 'Small silver accent ring on left earcup and foldable hinge',
  images: [],
  location: 'Main University Library, 2nd Floor',
  city: 'Seattle',
  state: 'WA',
  country: 'USA',
  latitude: 47.6553,
  longitude: -122.3035,
  eventDate: '2026-12-08',
  eventTime: '14:30',
  status: 'open',
  publicListing: true,
  createdAt: '2026-12-08T22:30:00Z',
  updatedAt: '2026-12-08T22:30:00Z',
};

const matchingFound: ItemReport = {
  id: 'found-1',
  userId: 'user-b',
  userDisplayName: 'Liam Patel',
  itemType: 'found',
  title: 'Black & Silver Wireless Headphones',
  description: 'Matte black over-ear Aether headphones found on oak study table at University Library.',
  category: 'Electronics',
  color: 'Matte Black',
  brand: 'Aether',
  distinctiveFeatures: 'Foldable hinge with brushed silver accent ring',
  images: [],
  location: 'Main University Library Reading Room',
  city: 'Seattle',
  state: 'WA',
  country: 'USA',
  latitude: 47.6555,
  longitude: -122.3038,
  eventDate: '2026-12-08',
  eventTime: '16:00',
  status: 'open',
  publicListing: true,
  createdAt: '2026-12-09T00:00:00Z',
  updatedAt: '2026-12-09T00:00:00Z',
};

const unrelatedFound: ItemReport = {
  id: 'found-2',
  userId: 'user-c',
  userDisplayName: 'Elena Vance',
  itemType: 'found',
  title: 'Cognac Leather Wallet',
  description: 'Brown leather bifold wallet found in transit concourse.',
  category: 'Wallets',
  color: 'Brown',
  brand: 'Unknown',
  distinctiveFeatures: 'Contrast stitching along edge',
  images: [],
  location: 'Central Station Gate B',
  city: 'Portland',
  state: 'OR',
  country: 'USA',
  latitude: 45.5231,
  longitude: -122.6765,
  eventDate: '2026-11-10',
  eventTime: '09:00',
  status: 'open',
  publicListing: true,
  createdAt: '2026-11-10T17:00:00Z',
  updatedAt: '2026-11-10T17:00:00Z',
};

test('normalizeWeights sums to 1.0 even with custom inputs', () => {
  const normalized = normalizeWeights({
    image: 60,
    description: 40,
    category: 20,
    color: 20,
    features: 30,
    location: 20,
    time: 10,
  });
  const total =
    normalized.image +
    normalized.description +
    normalized.category +
    normalized.color +
    normalized.features +
    normalized.location +
    normalized.time;
  assert.ok(Math.abs(total - 1) < 1e-9);
});

test('classifyMatchScore maps thresholds accurately', () => {
  assert.equal(classifyMatchScore(94), 'Very Strong Match');
  assert.equal(classifyMatchScore(82), 'Strong Match');
  assert.equal(classifyMatchScore(64), 'Possible Match');
  assert.equal(classifyMatchScore(42), 'Low Confidence');
});

test('matching engine ranks compatible pair much higher than unrelated item', () => {
  const ranked = rankMatchesForItem(baseLost, [unrelatedFound, matchingFound], DEFAULT_MATCH_WEIGHTS);
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].foundItemId, 'found-1');
  assert.ok(ranked[0].overallScore >= 75);
  assert.ok(
    ranked[0].classification === 'Strong Match' ||
      ranked[0].classification === 'Very Strong Match'
  );
});

test('computeDeterministicMatch supports AI score overrides cleanly', () => {
  const result = computeDeterministicMatch(baseLost, matchingFound, DEFAULT_MATCH_WEIGHTS, {
    imageScore: 95,
    descriptionScore: 92,
    explanation: 'Visual and semantic confirmation from Gemini.',
  });
  assert.equal(result.imageScore, 95);
  assert.equal(result.descriptionScore, 92);
  assert.ok(result.overallScore >= 90);
  assert.equal(result.classification, 'Very Strong Match');
});

test('redactSensitiveText masks emails, phone numbers, and serial numbers', () => {
  const input = 'Contact john@example.com or 555-123-4567; SN98347291A visible.';
  const clean = redactSensitiveText(input);
  assert.equal(clean.includes('john@example.com'), false);
  assert.equal(clean.includes('555-123-4567'), false);
  assert.equal(clean.includes('SN98347291A'), false);
});

test('detectPotentialDuplicates identifies near-identical reports in same category', () => {
  const dup: ItemReport = {
    ...baseLost,
    id: 'lost-dup',
    title: 'Aether Wireless Over-Ear Headphones',
  };
  const foundDups = detectPotentialDuplicates(dup, [baseLost, matchingFound]);
  assert.equal(foundDups.length, 1);
  assert.equal(foundDups[0].id, 'lost-1');
});
