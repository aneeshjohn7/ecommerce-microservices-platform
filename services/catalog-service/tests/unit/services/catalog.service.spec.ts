import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { CatalogService } from '../../../src/services/catalog.service';
import { CatalogRepository } from '../../../src/repositories/catalog.repository';
import { TEST_PRODUCTS } from '../../fixtures/catalog.fixture';

describe('CatalogService', () => {
  let catalogService: CatalogService;
  let mockCatalogRepository: jest.Mocked<CatalogRepository>;

  beforeEach(() => {
    mockCatalogRepository = {
      getProduct: jest.fn(),
    } as unknown as jest.Mocked<CatalogRepository>;

    catalogService = new CatalogService(mockCatalogRepository);
  });

  describe('getProduct', () => {
    it('should return product when found', async () => {
      mockCatalogRepository.getProduct.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      const result = await catalogService.getProduct('prod-123');

      expect(result).toEqual(TEST_PRODUCTS.VALID_PRODUCT);
      expect(mockCatalogRepository.getProduct).toHaveBeenCalledWith('prod-123');
      expect(mockCatalogRepository.getProduct).toHaveBeenCalledTimes(1);
    });

    it('should return null when product not found', async () => {
      mockCatalogRepository.getProduct.mockResolvedValue(null);

      const result = await catalogService.getProduct('prod-nonexistent');

      expect(result).toBeNull();
      expect(mockCatalogRepository.getProduct).toHaveBeenCalledWith('prod-nonexistent');
    });

    it('should pass correct product ID to repository', async () => {
      mockCatalogRepository.getProduct.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      await catalogService.getProduct('prod-456');

      expect(mockCatalogRepository.getProduct).toHaveBeenCalledWith('prod-456');
    });

    it('should handle repository errors', async () => {
      const error = new Error('Database connection failed');
      mockCatalogRepository.getProduct.mockRejectedValue(error);

      await expect(catalogService.getProduct('prod-123')).rejects.toThrow('Database connection failed');
    });

    it('should return product with correct structure', async () => {
      mockCatalogRepository.getProduct.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      const result = await catalogService.getProduct('prod-123');

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('price');
      expect(result).toHaveProperty('sku');
    });

    it('should return product with correct data types', async () => {
      mockCatalogRepository.getProduct.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      const result = await catalogService.getProduct('prod-123');

      expect(typeof result?.id).toBe('string');
      expect(typeof result?.name).toBe('string');
      expect(typeof result?.price).toBe('number');
    });

    it('should handle multiple consecutive calls', async () => {
      mockCatalogRepository.getProduct.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      const result1 = await catalogService.getProduct('prod-123');
      const result2 = await catalogService.getProduct('prod-456');

      expect(result1).toEqual(TEST_PRODUCTS.VALID_PRODUCT);
      expect(result2).toEqual(TEST_PRODUCTS.VALID_PRODUCT);
      expect(mockCatalogRepository.getProduct).toHaveBeenCalledTimes(2);
    });
  });
});
