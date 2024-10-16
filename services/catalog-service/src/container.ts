import prisma from './config/database';
import { CatalogController } from './controllers/catalog.controller';
import { CatalogService } from './services/catalog.service';
import { CatalogRepository } from './repositories/catalog.repository';
import { CacheService } from './services/cache.service';


// Repositories
const catalogRepository = new CatalogRepository(prisma);

// Services
const cacheService = new CacheService();
const catalogService = new CatalogService(catalogRepository, cacheService);

// Controllers
export const catalogController = new CatalogController(catalogService);