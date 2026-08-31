import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../App.js';

// Mock API client to return valid seed-like responses during unit tests
vi.mock('../api/client.js', () => ({
  apiClient: {
    get: vi.fn().mockImplementation((url: string) => {
      if (url.includes('/categories')) {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                id: 'cat-1',
                name: 'Cybernetic Wearables',
                slug: 'cybernetic-wearables',
                description: 'Biometric titanium neural rings and chronographs.',
                image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',
                itemCount: 9,
                subcategories: [],
              },
            ],
          },
        });
      }
      return Promise.resolve({
        data: {
          success: true,
          data: [
            {
              _id: 'prod-1',
              id: 'prod-1',
              name: 'Aether Chrono Apex',
              slug: 'aether-chrono-apex',
              description: 'Grade-5 forged titanium unibody biometric chronograph.',
              brand: 'AURA Atelier',
              categorySlug: 'cybernetic-wearables',
              price: 1290,
              discountPrice: 1090,
              stock: 14,
              rating: 4.9,
              reviewCount: 142,
              images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800'],
              featured: true,
              trending: true,
              isFlashDeal: true,
            },
          ],
          meta: {
            page: 1,
            limit: 12,
            totalProducts: 1,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        },
      });
    }),
  },
}));

describe('New Kart Frontend Application Mount', () => {
  it('renders New Kart brand and navigation elements', () => {
    render(<App />);
    const brandElements = screen.getAllByText(/New Kart/i);
    expect(brandElements.length).toBeGreaterThanOrEqual(1);
    expect(brandElements[0]).toBeInTheDocument();

    const collectionsLinks = screen.getAllByText(/Collections/i);
    expect(collectionsLinks.length).toBeGreaterThanOrEqual(1);
    expect(collectionsLinks[0]).toBeInTheDocument();
  });
});
