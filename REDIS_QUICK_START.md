# Redis Caching - Quick Start Guide

## 🚀 Getting Started

### Prerequisites
- Docker and Docker Compose installed
- Node.js 18+ (for local development)
- npm 9+ (for local development)

## 📦 Installation

### Step 1: Install Dependencies
```bash
cd services/catalog-service
npm install
```

This will install the new Redis packages:
- `redis@^4.6.11`
- `ioredis@^5.3.2`

### Step 2: Verify Environment Configuration
Check `.env.dev` has the Redis URL:
```bash
REDIS_URL=redis://redis:6379
```

For local Redis (not Docker):
```bash
REDIS_URL=redis://localhost:6379
```

## 🐳 Docker Setup

### Start All Services
```bash
# From project root
docker-compose -f docker-compose.dev.yml up -d
```

This will:
- Start Redis container on port 6379
- Start catalog-service (waits for Redis to be healthy)
- Create microservices_network for inter-service communication

### Verify Redis is Running
```bash
# Check container status
docker ps | grep redis

# Test Redis connection
docker exec redis-dev redis-cli ping
# Should output: PONG
```

## 🧪 Testing

### Run All Tests
```bash
cd services/catalog-service
npm test
```

Expected output:
```
Test Suites: 6 passed, 6 total
Tests:       60 passed, 60 total
```

### Run Cache-Specific Tests
```bash
# Cache service tests only
npm test -- cache.service.spec.ts

# Catalog service tests (with caching)
npm test -- catalog.service.spec.ts

# Watch mode for development
npm test:watch
```

### Run with Coverage
```bash
npm test:coverage
```

## 🔨 Build

### Compile TypeScript
```bash
npm run build
```

Output: `dist/` directory with compiled JavaScript

## ⚙️ Configuration

### Environment Variables

**Local Development (not Docker):**
```
REDIS_URL=redis://localhost:6379
```

**Docker Development:**
```
REDIS_URL=redis://redis:6379
```

**Production:**
```
REDIS_URL=redis://your-redis-host:your-port
```

**With Redis Auth:**
```
REDIS_URL=redis://:password@your-redis-host:6379
```

## 📝 Usage

### In Your Service
```typescript
import { CacheService } from '../services/cache.service';

class MyService {
  constructor(
    private cacheService: CacheService,
    private repository: MyRepository
  ) {}

  async getData(id: string) {
    const cacheKey = `data:${id}`;

    // Try cache first
    const cached = await this.cacheService.get<Data>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from database
    const data = await this.repository.get(id);

    // Cache for 1 hour
    if (data) {
      await this.cacheService.set(cacheKey, data, 3600);
    }

    return data;
  }

  async updateData(id: string, updates: any) {
    // Update database
    const result = await this.repository.update(id, updates);
    
    // Invalidate cache
    await this.cacheService.delete(`data:${id}`);
    
    return result;
  }
}
```

## 🔍 Monitoring Cache

### View Cache Debug Logs
```bash
# Start service with debug logs
DEBUG=* npm run dev

# Or use grep to filter cache logs
npm run dev 2>&1 | grep "\[Cache\]"
```

Expected log output:
```
[Cache] HIT: product:prod-123
[Cache] MISS: product:prod-456
[Cache] SET: product:prod-456 (TTL: 3600s)
[Cache] DELETE: product:prod-123
```

### Redis CLI Commands
```bash
# Connect to Redis
docker exec -it redis-dev redis-cli

# View all keys
redis-cli KEYS *

# View specific key
redis-cli GET product:prod-123

# View cache stats
redis-cli INFO stats

# Clear all cache
redis-cli FLUSHDB

# Monitor all operations
redis-cli MONITOR
```

## 🛑 Stopping Services

### Stop All Containers
```bash
docker-compose -f docker-compose.dev.yml down
```

### Stop Only Redis
```bash
docker-compose -f docker-compose.dev.yml stop redis
```

### Remove All Data (WARNING: Destructive)
```bash
docker-compose -f docker-compose.dev.yml down -v
```

## 🐛 Troubleshooting

### "Cannot connect to Redis"
```bash
# Check if Redis is running
docker ps | grep redis

# Check Redis logs
docker logs redis-dev

# Test connection
docker exec redis-dev redis-cli ping
```

### "REDIS_URL not found"
```bash
# Verify .env.dev exists
cat services/catalog-service/.env.dev | grep REDIS_URL

# Should output: REDIS_URL=redis://redis:6379
```

### "Cache not working"
1. Check debug logs: `npm run dev 2>&1 | grep "\[Cache\]"`
2. Verify Redis connection: `docker exec redis-dev redis-cli ping`
3. Check if key exists: `docker exec redis-dev redis-cli GET product:prod-123`

### TypeScript Compilation Errors
```bash
# Clear and rebuild
rm -rf dist/
npm run build

# Or fix on save
npm run build --watch
```

## 📊 Performance Verification

### Test Cache Performance
```bash
# Run test to verify caching
npm test -- catalog.service.spec.ts

# Check test output for caching behavior:
# - "should return product from cache when available"
# - "should fetch from repository and cache when not in cache"
# - "should use correct cache key format"
```

## 🔄 Development Workflow

### 1. Start Services
```bash
docker-compose -f docker-compose.dev.yml up -d
```

### 2. Start Development Server
```bash
cd services/catalog-service
npm run dev
```

Watches for changes and auto-reloads.

### 3. Run Tests During Development
```bash
# In another terminal
npm test:watch
```

Auto-runs tests on file changes.

### 4. Monitor Logs
```bash
# In another terminal
npm run dev 2>&1 | grep "\[Cache\]"
```

### 5. Test API Calls
```bash
# Test product endpoint
curl http://localhost:3002/api/v1/products/prod-123

# Second call should show cache hit in logs
curl http://localhost:3002/api/v1/products/prod-123
```

## 📚 More Information

For detailed documentation, see: `REDIS_CACHING_SETUP.md`

Topics covered:
- Architecture overview
- API reference
- Configuration guide
- Performance characteristics
- Security considerations
- Future enhancements
- Complete troubleshooting guide

## ✅ Verification Checklist

After setup, verify:
- [ ] Redis container is running: `docker ps | grep redis`
- [ ] All tests pass: `npm test`
- [ ] TypeScript compiles: `npm run build`
- [ ] Debug logs show cache operations: `npm run dev`
- [ ] Cache hits are visible in logs
- [ ] Database fallback works when cache misses

## 🎉 You're Ready!

The Redis caching is now fully configured and ready to use. Start the development server and begin caching!

```bash
# Start everything
docker-compose -f docker-compose.dev.yml up -d
cd services/catalog-service
npm run dev

# In another terminal, run tests
npm test

# Success! 🎊
```
