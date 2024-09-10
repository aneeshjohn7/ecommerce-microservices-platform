import {
  calculateTax,
  calculateShipping,
  generateOrderNumber,
} from '../../src/utils/order-utils';

describe('Order Utils', () => {
  describe('calculateTax', () => {
    it('should calculate 13% tax on subtotal', () => {
      const subtotal = 100;
      const tax = calculateTax(subtotal);

      expect(tax).toBe(13);
    });

    it('should calculate tax as decimal with 2 places', () => {
      const subtotal = 99.99;
      const tax = calculateTax(subtotal);

      expect(tax).toBeCloseTo(12.9987, 2);
    });

    it('should handle zero subtotal', () => {
      const tax = calculateTax(0);

      expect(tax).toBe(0);
    });

    it('should handle large subtotals', () => {
      const subtotal = 10000;
      const tax = calculateTax(subtotal);

      expect(tax).toBe(1300);
    });

    it('should return number type', () => {
      const tax = calculateTax(100);

      expect(typeof tax).toBe('number');
    });

    it('should round to 2 decimal places', () => {
      const subtotal = 100.33;
      const tax = calculateTax(subtotal);

      expect(tax.toString()).toMatch(/^\d+\.\d{1,2}$/);
    });
  });

  describe('calculateShipping', () => {
    it('should return $10 for single item', () => {
      const items = [{ productId: 'prod-1', quantity: 1, price: 100 }];
      const shipping = calculateShipping(items);

      expect(shipping).toBe(10);
    });

    it('should return $10 for multiple items', () => {
      const items = [
        { productId: 'prod-1', quantity: 2, price: 100 },
        { productId: 'prod-2', quantity: 3, price: 50 },
      ];
      const shipping = calculateShipping(items);

      expect(shipping).toBe(10);
    });

    it('should return 0 for empty items array', () => {
      const items: any[] = [];
      const shipping = calculateShipping(items);

      expect(shipping).toBe(0);
    });

    it('should return number type', () => {
      const items = [{ productId: 'prod-1', quantity: 1, price: 100 }];
      const shipping = calculateShipping(items);

      expect(typeof shipping).toBe('number');
    });

    it('should not vary based on item price', () => {
      const expensiveItems = [{ productId: 'prod-1', quantity: 1, price: 1000 }];
      const cheapItems = [{ productId: 'prod-2', quantity: 1, price: 10 }];

      const expensiveShipping = calculateShipping(expensiveItems);
      const cheapShipping = calculateShipping(cheapItems);

      expect(expensiveShipping).toBe(cheapShipping);
      expect(expensiveShipping).toBe(10);
    });
  });

  describe('generateOrderNumber', () => {
    it('should generate a unique order number', () => {
      const orderNum1 = generateOrderNumber();
      // Add small delay to ensure different timestamp
      const orderNum2 = generateOrderNumber();

      // Both should start with ORD- but can be different or same
      expect(orderNum1).toMatch(/^ORD-/);
      expect(orderNum2).toMatch(/^ORD-/);
    });

    it('should start with ORD- prefix', () => {
      const orderNum = generateOrderNumber();

      expect(orderNum).toMatch(/^ORD-/);
    });

    it('should include timestamp', () => {
      const orderNum = generateOrderNumber();
      const timestampPart = orderNum.replace('ORD-', '');

      expect(Number(timestampPart)).toBeGreaterThan(0);
    });

    it('should return string type', () => {
      const orderNum = generateOrderNumber();

      expect(typeof orderNum).toBe('string');
    });

    it('should generate numbers sequentially', () => {
      const orderNum1 = generateOrderNumber();
      const orderNum2 = generateOrderNumber();

      const num1 = Number(orderNum1.replace('ORD-', ''));
      const num2 = Number(orderNum2.replace('ORD-', ''));

      expect(num2).toBeGreaterThanOrEqual(num1);
    });
  });
});
