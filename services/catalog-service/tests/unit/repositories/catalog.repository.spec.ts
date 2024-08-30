import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { CatalogRepository } from '../../../src/repositories/catalog.repository';
import { TEST_PRODUCTS } from '../../fixtures/catalog.fixture';

describe('CatalogRepository', () => {
  let catalogRepository: CatalogRepository;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      product: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    } as any;

    catalogRepository = new CatalogRepository(mockPrisma);
  });

  describe('getProduct', () => {
    it('should fetch product by ID', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      const result = await catalogRepository.getProduct('prod-123');

      expect(result).toEqual(TEST_PRODUCTS.VALID_PRODUCT);
      expect(mockPrisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: 'prod-123' },
      });
    });

    it('should return null when product not found', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      const result = await catalogRepository.getProduct('prod-nonexistent');

      expect(result).toBeNull();
    });

    it('should pass correct where clause to findUnique', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      await catalogRepository.getProduct('prod-456');

      expect(mockPrisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: 'prod-456' },
      });
    });

    it('should handle database errors', async () => {
      const error = new Error('Database error');
      mockPrisma.product.findUnique.mockRejectedValue(error);

      await expect(catalogRepository.getProduct('prod-123')).rejects.toThrow('Database error');
    });

    it('should return product with all fields', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      const result = await catalogRepository.getProduct('prod-123');

      expect(result).toHaveProperty('id', 'prod-123');
      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('price');
      expect(result).toHaveProperty('sku');
      expect(result).toHaveProperty('categoryId');
    });

    it('should handle special characters in product ID', async () => {
      const specialId = 'prod-123-abc_xyz';
      mockPrisma.product.findUnique.mockResolvedValue(TEST_PRODUCTS.VALID_PRODUCT);

      await catalogRepository.getProduct(specialId);

      expect(mockPrisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: specialId },
      });
    });

    it('should handle empty string product ID', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      const result = await catalogRepository.getProduct('');

      expect(mockPrisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: '' },
      });
    });
  });
});
