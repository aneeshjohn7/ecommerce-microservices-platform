import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { CatalogService } from '../../../src/services/catalog.service';
import { CatalogRepository } from '../../../src/repositories/catalog.repository';
import { CacheService } from '../../../src/services/cache.service';
import { TEST_PRODUCTS } from '../../fixtures/catalog.fixture';

describe('CatalogService', () => {
  let catalogService: CatalogService;
  let mockCatalogRepository: jest.Mocked<CatalogRepository>;
  let mockCacheService: jest.Mocked<CacheService>;

  beforeEach(() => {
    mockCatalogRepository = {
      getProduct: jest.fn(),
    } as unknown as jest.Mocked<CatalogRepository>;

    mockCacheService = {
      get: jest.fn(),
      set: jest.fn(),
      delete: jest.fn(),
      flush: jest.fn(),
      exists: jest.fn(),
    } as unknown as jest.Mocked<CacheService>;

    catalogService = new CatalogService(mockCatalogRepository, mockCacheService);
  });

  describe('getProduct', () => {
    it('should return product from cache when available', async () => {
      const product = TEST_PRODUCTS.VALID_PRODUCT;
      mockCacheService.get.mockResolvedValue(product);

      const result = await catalogService.getProduct('prod-123');

      expect(result).toEqual(product);
      expect(mockCacheService.get).toHaveBeenCalledWith('product:prod-123');
      expect(mockCatalogRepository.getProduct).not.toHaveBeenCalled();
    });

    it('should fetch from repository and cache when not in cache', async () => {
      const product = TEST_PRODUCTS.VALID_PRODUCT;
      mockCacheService.get.mockResolvedValue(null);
      mockCatalogRepository.getProduct.mockResolvedValue(product);

      const result = await catalogService.getProduct('prod-123');

      expect(result).toEqual(product);
      expect(mockCacheService.get).toHaveBeenCalledWith('product:prod-123');
      expect(mockCatalogRepository.getProduct).toHaveBeenCalledWith('prod-123');
      expect(mockCacheService.set).toHaveBeenCalledWith('product:prod-123', product, 3600);
    });

    it('should not cache null results', async () => {
      mockCacheService.get.mockResolvedValue(null);
      mockCatalogRepository.getProduct.mockResolvedValue(null);

      const result = await catalogService.getProduct('prod-nonexistent');

      expect(result).toBeNull();
      expect(mockCacheService.get).toHaveBeenCalledWith('product:prod-nonexistent');
      expect(mockCatalogRepository.getProduct).toHaveBeenCalledWith('prod-nonexistent');
      expect(mockCacheService.set).not.toHaveBeenCalled();
    });

    it('should use correct cache key format', async () => {
      mockCacheService.get.mockResolvedValue(null);
      mockCatalogRepository.getProduct.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      await catalogService.getProduct('prod-456');

      expect(mockCacheService.get).toHaveBeenCalledWith('product:prod-456');
      expect(mockCacheService.set).toHaveBeenCalledWith('product:prod-456', TEST_PRODUCTS.VALID_PRODUCT, 3600);
    });

    it('should use 1-hour TTL for cache', async () => {
      const product = TEST_PRODUCTS.VALID_PRODUCT;
      mockCacheService.get.mockResolvedValue(null);
      mockCatalogRepository.getProduct.mockResolvedValue(product);

      await catalogService.getProduct('prod-123');

      expect(mockCacheService.set).toHaveBeenCalledWith('product:prod-123', product, 3600);
    });

    it('should return product with correct structure', async () => {
      mockCacheService.get.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      const result = await catalogService.getProduct('prod-123');

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('price');
      expect(result).toHaveProperty('sku');
    });

    it('should handle multiple consecutive calls with caching', async () => {
      const product = TEST_PRODUCTS.VALID_PRODUCT;
      mockCacheService.get.mockResolvedValue(product);

      const result1 = await catalogService.getProduct('prod-123');
      const result2 = await catalogService.getProduct('prod-123');

      expect(result1).toEqual(product);
      expect(result2).toEqual(product);
      expect(mockCatalogRepository.getProduct).not.toHaveBeenCalled();
    });
  });
});
