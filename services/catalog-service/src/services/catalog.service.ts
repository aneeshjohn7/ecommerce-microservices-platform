import { CatalogRepository } from '../repositories/catalog.repository';
import { CacheService } from './cache.service';

export class CatalogService {
  private readonly cacheKeyPrefix = 'product';
  private readonly cacheTTL = 3600; // 1 hour

  constructor(
    private catalogRepository: CatalogRepository,
    private cacheService: CacheService,
  ) {}

  async getProduct(productId: string) {
    const cacheKey = `${this.cacheKeyPrefix}:${productId}`;

    // Try to get from cache first
    const cached = await this.cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }

    // If not in cache, fetch from database
    const product = await this.catalogRepository.getProduct(productId);

    // Store in cache if product exists
    if (product) {
      await this.cacheService.set(cacheKey, product, this.cacheTTL);
    }

    return product;
  }
}

