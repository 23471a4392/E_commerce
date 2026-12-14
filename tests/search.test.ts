import { describe, it, expect } from "vitest";
import { tokenize, scoreDocument, parseQuery, searchCatalog, autocompleteSuggestions } from "../shared/utils/searchEngine";

const sampleDocs = [
  { id: "1", title: "Wireless Headphones", description: "Premium noise cancelling headphones", brand: "Sony", category: "electronics", tags: ["audio", "wireless"], price: 199, rating: 4.5, reviewCount: 120, inStock: true, createdAt: "2024-01-01" },
  { id: "2", title: "Running Shoes", description: "Lightweight running shoes for marathon", brand: "Nike", category: "fashion", tags: ["shoes", "sport"], price: 129, rating: 4.8, reviewCount: 300, inStock: true, createdAt: "2024-02-01" },
  { id: "3", title: "Coffee Maker", description: "Automatic drip coffee machine", brand: "Breville", category: "home", tags: ["kitchen", "appliance"], price: 89, rating: 4.2, reviewCount: 50, inStock: false, createdAt: "2024-03-01" },
];

describe("Search Engine", () => {
  it("tokenizes text", () => {
    const tokens = tokenize("The Wireless Headphones are great");
    expect(tokens).toContain("wireless");
    expect(tokens).toContain("headphones");
    expect(tokens).not.toContain("the");
  });

  it("scores documents", () => {
    const score = scoreDocument(sampleDocs[0], ["wireless", "headphones"]);
    expect(score).toBeGreaterThan(0);
  });

  it("searches catalog", () => {
    const result = searchCatalog(sampleDocs, { q: "headphones" });
    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.documents[0].title).toContain("Headphones");
  });

  it("filters by category", () => {
    const result = searchCatalog(sampleDocs, { categories: ["fashion"] });
    expect(result.documents.every(d => d.category === "fashion")).toBe(true);
  });

  it("provides autocomplete", () => {
    const suggestions = autocompleteSuggestions(sampleDocs, "wir");
    expect(suggestions.length).toBeGreaterThan(0);
    expect(autocompleteSuggestions(sampleDocs, "w")).toEqual([]);
  });

  it("returns zero score for unmatched tokens and supports inline brand/category operators", () => {
    expect(scoreDocument(sampleDocs[1], ["headphones"])).toBe(0);

    const parsed = parseQuery("brand:Nike category:fashion shoes");
    expect(parsed.filters.brands).toEqual(["Nike"]);
    expect(parsed.filters.categories).toEqual(["fashion"]);
    expect(parsed.tokens).toEqual(["shoes"]);

    const inlineFiltered = searchCatalog(sampleDocs, { q: "brand:Sony headphones" });
    expect(inlineFiltered.total).toBe(1);
    expect(inlineFiltered.documents[0].id).toBe("1");
  });

  it("supports price, stock, rating filters, sorting, facets, and pagination", () => {
    const inStockSorted = searchCatalog(sampleDocs, {
      inStockOnly: true,
      minPrice: 100,
      maxPrice: 250,
      minRating: 4.5,
      sort: "price_asc",
      page: 1,
      pageSize: 1,
    });

    expect(inStockSorted.total).toBe(2);
    expect(inStockSorted.documents).toHaveLength(1);
    expect(inStockSorted.documents[0].id).toBe("2");
    expect(inStockSorted.facets.categories.length).toBe(2);
    expect(inStockSorted.facets.priceBuckets.reduce((s, b) => s + b.count, 0)).toBe(2);

    const byNewest = searchCatalog(sampleDocs, { sort: "newest" });
    expect(byNewest.documents[0].id).toBe("3");
  });
});
