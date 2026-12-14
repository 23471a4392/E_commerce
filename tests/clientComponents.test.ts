import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { KpiCards } from '../client/src/components/admin/KpiCards';
import { SalesCharts } from '../client/src/components/admin/SalesCharts';
import { HeroSection } from '../client/src/components/home/HeroSection';
import { ActiveFilterChips } from '../client/src/components/product/ActiveFilterChips';
import { ProductCard } from '../client/src/components/product/ProductCard';
import {
  Badge,
  Button,
  EmptyState,
  Pagination,
  RatingStars,
} from '../client/src/components/ui';
import { AppProviders } from '../client/src/context';
import { NotFoundPage } from '../client/src/pages/NotFoundPage';
import { ApiClientError, buildQueryString } from '../client/src/services/apiClient';

describe('Frontend Client Components & Utilities', () => {
  it('serializes query strings and constructs ApiClientError cleanly', () => {
    const qs = buildQueryString({
      search: 'keyboard',
      brands: ['keyforge', 'logi'],
      empty: '',
      inStock: true,
    });
    expect(qs).toContain('search=keyboard');
    expect(qs).toContain('brands=keyforge%2Clogi');
    expect(qs).toContain('inStock=true');
    expect(qs).not.toContain('empty');

    const err = new ApiClientError('Unauthorized', 401, 'UNAUTHORIZED', { reason: 'expired' });
    expect(err.status).toBe(401);
    expect(err.code).toBe('UNAUTHORIZED');
    expect(err.message).toBe('Unauthorized');
  });

  it('renders design-system UI primitives with accessible attributes', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        'div',
        null,
        React.createElement(Button, { variant: 'primary' }, 'Checkout Now'),
        React.createElement(Badge, { variant: 'success', children: 'In Stock' }),
        React.createElement(RatingStars, { rating: 4.5, reviewCount: 18 }),
        React.createElement(Pagination, { page: 2, totalPages: 5, onPageChange: () => {} }),
        React.createElement(EmptyState, {
          title: 'Nothing here',
          description: 'Try another filter.',
        })
      )
    );

    expect(html).toContain('Checkout Now');
    expect(html).toContain('In Stock');
    expect(html).toContain('Rated 4.5 out of 5 stars');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('Nothing here');
  });

  it('renders ProductCard in grid and list modes and ActiveFilterChips', () => {
    const cardHtml = renderToStaticMarkup(
      React.createElement(ProductCard, {
        id: 'p-1',
        slug: 'studio-mic',
        title: 'Studio Condenser Mic',
        price: 129,
        originalPrice: 159,
        rating: 4.8,
        reviewCount: 42,
        imageUrl: 'https://example.com/mic.jpg',
        brand: 'AudioTech',
        category: 'Audio',
        inStock: true,
        isFeatured: true,
        viewMode: 'list',
      })
    );
    expect(cardHtml).toContain('Studio Condenser Mic');
    expect(cardHtml).toContain('$129.00');
    expect(cardHtml).toContain('Save 19%');
    expect(cardHtml).toContain('Wishlist Studio Condenser Mic');

    const chipsHtml = renderToStaticMarkup(
      React.createElement(ActiveFilterChips, {
        filters: {
          search: 'mic',
          categories: ['audio'],
          brands: [],
          minPrice: 0,
          maxPrice: 5000,
          minRating: 4,
          inStockOnly: true,
          sortBy: 'featured',
          viewMode: 'grid',
        },
        priceRange: { min: 0, max: 5000 },
        categoryNames: { audio: 'Audio Gear' },
        onChange: () => {},
      })
    );
    expect(chipsHtml).toContain('Audio Gear');
    expect(chipsHtml).toContain('4+ stars');
    expect(chipsHtml).toContain('Clear all');
  });

  it('renders HeroSection, NotFoundPage, and Admin analytics components inside Router/Providers', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(
          AppProviders,
          null,
          React.createElement(HeroSection, {
            categories: [
              { id: 'c1', name: 'Electronics', slug: 'electronics', description: 'Devices' },
            ],
          }),
          React.createElement(NotFoundPage),
          React.createElement(KpiCards, {
            metrics: {
              totalRevenue: 12450,
              revenueGrowthPercent: 14.2,
              totalOrders: 95,
              ordersGrowthPercent: 8.5,
              averageOrderValue: 131.05,
              aovGrowthPercent: 2.1,
              totalCustomers: 64,
              customersGrowthPercent: 5.0,
            },
          }),
          React.createElement(SalesCharts, {
            monthlySales: [{ month: 'Jan', revenue: 5000, orders: 40 }],
            categoryRevenue: [{ categoryName: 'Electronics', revenue: 5000, percentage: 100 }],
            topProducts: [
              {
                id: 'p1',
                title: 'Mechanical Keyboard',
                thumbnail: '',
                categoryName: 'Electronics',
                price: 149,
                totalUnitsSold: 30,
                totalRevenue: 4470,
                stockQuantity: 12,
              },
            ],
          })
        )
      )
    );

    expect(html).toContain('Precision Gear');
    expect(html).toContain('404 — Page Not Found');
    expect(html).toContain('Total Revenue');
    expect(html).toContain('Mechanical Keyboard');
  });
});
