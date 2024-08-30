export const TEST_PRODUCTS = {
  VALID_PRODUCT: {
    id: 'prod-123',
    name: 'Test Product',
    slug: 'test-product',
    description: 'A test product',
    price: 99.99 as any,
    sku: 'SKU-001',
    status: 'active',
    categoryId: 'cat-1',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
  ANOTHER_PRODUCT: {
    id: 'prod-456',
    name: 'Another Product',
    slug: 'another-product',
    description: 'Another test product',
    price: 149.99 as any,
    sku: 'SKU-002',
    status: 'active',
    categoryId: 'cat-2',
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
  },
  LOW_STOCK_PRODUCT: {
    id: 'prod-789',
    name: 'Low Stock Product',
    slug: 'low-stock-product',
    description: 'Product with low stock',
    price: 49.99 as any,
    sku: 'SKU-003',
    status: 'active',
    categoryId: 'cat-1',
    createdAt: new Date('2024-01-03'),
    updatedAt: new Date('2024-01-03'),
  },
};

export const TEST_USER_ID = 'user-123';

export const TEST_TOKENS = {
  VALID_TOKEN: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1c2VyLTEyMyIsImlhdCI6MTcwMDAwMDAwMH0.test',
  EXPIRED_TOKEN: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1c2VyLTEyMyIsImlhdCI6MTAwMDAwMDAwfQ.expired',
};

export const TEST_HEADERS = {
  withValidAuth: {
    authorization: `Bearer ${TEST_TOKENS.VALID_TOKEN}`,
  },
  withExpiredAuth: {
    authorization: `Bearer ${TEST_TOKENS.EXPIRED_TOKEN}`,
  },
  withoutAuth: {},
};
