import { CatalogService } from '../../src/services/catalog.service';
import catalogClient from '../../src/clients/catalog.client';

jest.mock('../../src/clients/catalog.client');

describe('CatalogService', () => {
  let catalogService: CatalogService;
  let mockCatalogClient: any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockCatalogClient = catalogClient as jest.Mocked<typeof catalogClient>;
    catalogService = new CatalogService();
  });

  describe('getProduct', () => {
    it('should fetch a single product by ID', async () => {
      const productId = 'product-123';
      const mockProduct = {
        id: 'product-123',
        name: 'Test Product',
        price: 100,
        status: 'ACTIVE',
      };

      mockCatalogClient.get.mockResolvedValue({
        data: mockProduct,
      });

      const result = await catalogService.getProduct(productId);

      expect(mockCatalogClient.get).toHaveBeenCalledWith(`/api/v1/products/${productId}`);
      expect(result).toEqual(mockProduct);
    });

    it('should throw error when product fetch fails', async () => {
      const productId = 'product-invalid';
      const error = new Error('Product not found');

      mockCatalogClient.get.mockRejectedValue(error);

      await expect(catalogService.getProduct(productId)).rejects.toThrow('Product not found');
    });

    it('should construct correct API endpoint', async () => {
      const productId = 'product-456';
      mockCatalogClient.get.mockResolvedValue({
        data: { id: productId, name: 'Product' },
      });

      await catalogService.getProduct(productId);

      expect(mockCatalogClient.get).toHaveBeenCalledWith('/api/v1/products/product-456');
    });
  });

  describe('getProducts', () => {
    it('should fetch multiple products', async () => {
      const productIds = ['product-1', 'product-2', 'product-3'];
      const mockProducts = [
        { id: 'product-1', name: 'Product 1', price: 100, status: 'ACTIVE' },
        { id: 'product-2', name: 'Product 2', price: 200, status: 'ACTIVE' },
        { id: 'product-3', name: 'Product 3', price: 300, status: 'ACTIVE' },
      ];

      mockCatalogClient.get
        .mockResolvedValueOnce({ data: mockProducts[0] })
        .mockResolvedValueOnce({ data: mockProducts[1] })
        .mockResolvedValueOnce({ data: mockProducts[2] });

      const results = await catalogService.getProducts(productIds);

      expect(mockCatalogClient.get).toHaveBeenCalledTimes(3);
      expect(results).toEqual(mockProducts);
    });

    it('should handle empty product list', async () => {
      mockCatalogClient.get.mockResolvedValue({ data: {} });

      const results = await catalogService.getProducts([]);

      expect(results).toEqual([]);
      expect(mockCatalogClient.get).not.toHaveBeenCalled();
    });

    it('should fail if any product fetch fails', async () => {
      const productIds = ['product-1', 'product-2'];
      const error = new Error('Network error');

      mockCatalogClient.get
        .mockResolvedValueOnce({ data: { id: 'product-1' } })
        .mockRejectedValueOnce(error);

      await expect(catalogService.getProducts(productIds)).rejects.toThrow('Network error');
    });

    it('should fetch all products in parallel', async () => {
      const productIds = ['product-1', 'product-2'];
      mockCatalogClient.get
        .mockResolvedValueOnce({ data: { id: 'product-1' } })
        .mockResolvedValueOnce({ data: { id: 'product-2' } });

      await catalogService.getProducts(productIds);

      expect(mockCatalogClient.get).toHaveBeenCalledTimes(2);
    });

    it('should map product IDs to API calls correctly', async () => {
      const productIds = ['prod-a', 'prod-b'];
      mockCatalogClient.get
        .mockResolvedValueOnce({ data: { id: 'prod-a' } })
        .mockResolvedValueOnce({ data: { id: 'prod-b' } });

      await catalogService.getProducts(productIds);

      expect(mockCatalogClient.get).toHaveBeenNthCalledWith(1, '/api/v1/products/prod-a');
      expect(mockCatalogClient.get).toHaveBeenNthCalledWith(2, '/api/v1/products/prod-b');
    });
  });
});
