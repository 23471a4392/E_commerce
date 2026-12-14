import { describe, expect, it } from 'vitest';
import { SearchEngineUtils } from '../shared/utils/search';
import type { Product } from '../shared/types';

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'prod-1',
  slug: 'wireless-mechanical-keyboard',
  title: 'Wireless Mechanical Keyboard',
  shortDescription: 'Compact tactile wireless keyboard',
  description: 'Low-latency Bluetooth and USB-C mechanical keyboard with hot-swappable switches.',
  basePrice: 149,
  categoryId: 'cat-electronics',
  categoryName: 'Electronics',
  brandId: 'brand-keyforge',
  brandName: 'KeyForge',
  images: [],
  thumbnail: '',
  rating: 4.5,
  reviewCount: 40,
  inStock: true,
  stockQuantity: 20,
  isFeatured: false,
  tags: ['keyboard', 'mechanical', 'bluetooth'],
  variants: [],
  attributes: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('SearchEngineUtils (shared/utils/search)', () => {
  it('computes exact Levenshtein edit distances across edge cases', () => {
    expect(SearchEngineUtils.levenshteinDistance('keyboard', 'keyboard')).toBe(0);
    expect(SearchEngineUtils.levenshteinDistance('', 'abc')).toBe(3);
    expect(SearchEngineUtils.levenshteinDistance('abc', '')).toBe(3);
    expect(SearchEngineUtils.levenshteinDistance('kitten', 'sitting')).toBe(3);
    expect(SearchEngineUtils.levenshteinDistance('keybord', 'keyboard')).toBe(1);
  });

  it('scores title, brand, tag, and description matches proportionally', () => {
    const keyboard = makeProduct();
    const unrelated = makeProduct({
      id: 'prod-2',
      title: 'Cotton Running Socks',
      brandName: 'StrideWear',
      categoryName: 'Apparel',
      description: 'Breathable athletic crew socks.',
      tags: ['apparel', 'socks'],
    });

    const titleScore = SearchEngineUtils.calculateRelevanceScore(keyboard, ['keyboard']);
    const descOnlyScore = SearchEngineUtils.calculateRelevanceScore(keyboard, ['usb-c']);
    const zeroScore = SearchEngineUtils.calculateRelevanceScore(unrelated, ['keyboard']);

    expect(titleScore).toBeGreaterThan(descOnlyScore);
    expect(descOnlyScore).toBeGreaterThan(0);
    expect(zeroScore).toBe(0);
  });

  it('prevents popularity or featured boost from polluting zero-match products', () => {
    const featuredUnrelated = makeProduct({
      title: 'Ceramic Coffee Mug',
      brandName: 'BrewCraft',
      categoryName: 'Kitchen',
      description: 'Stoneware mug for espresso and drip coffee.',
      tags: ['kitchen', 'drinkware'],
      isFeatured: true,
      rating: 5,
    });

    expect(SearchEngineUtils.calculateRelevanceScore(featuredUnrelated, ['keyboard'])).toBe(0);
  });

  it('boosts featured and higher-rated matched products and handles fuzzy typos', () => {
    const standard = makeProduct({ isFeatured: false, rating: 3.0 });
    const featured = makeProduct({ isFeatured: true, rating: 5.0 });

    const standardScore = SearchEngineUtils.calculateRelevanceScore(standard, ['mechanical']);
    const featuredScore = SearchEngineUtils.calculateRelevanceScore(featured, ['mechanical']);
    expect(featuredScore).toBeGreaterThan(standardScore);

    const fuzzyScore = SearchEngineUtils.calculateRelevanceScore(standard, ['mechanicl']);
    expect(fuzzyScore).toBeGreaterThan(0);
  });
});
