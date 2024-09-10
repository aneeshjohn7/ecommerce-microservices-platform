import { OrderRepository } from '../../src/repositories/order.repository';
import { PrismaClient, Prisma } from '@prisma/client';

describe('OrderRepository', () => {
  let orderRepository: OrderRepository;
  let mockPrisma: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      order: {
        create: jest.fn(),
      },
    };

    orderRepository = new OrderRepository(mockPrisma as PrismaClient);
  });

  describe('createOrder', () => {
    const orderData: Prisma.OrderCreateInput = {
      id: 'order-123',
      userId: 'user-456',
      orderNumber: 'ORD-1234567890',
      status: 'PENDING',
      subtotal: 100,
      tax: 13,
      shipping: 10,
      discount: 0,
      grandTotal: 123,
      items: {
        create: [
          {
            productId: 'prod-1',
            productName: 'Product 1',
            price: 100,
            quantity: 1,
            subtotal: 100,
          },
        ],
      },
      shippingAddress: {
        create: {
          name: 'John Doe',
          phone: '555-1234',
          address: '123 Main St',
          city: 'Toronto',
          province: 'ON',
          postalCode: 'M5H 2N2',
          country: 'Canada',
        },
      },
      statusHistory: {
        create: {
          status: 'PENDING',
          changedAt: new Date(),
          changedBy: 'user-456',
        },
      },
      events: {
        create: {
          eventName: 'ORDER_CREATED',
          payload: {
            orderId: 'order-123',
            orderNumber: 'ORD-1234567890',
            userId: 'user-456',
            items: [],
          },
          createdAt: new Date(),
        },
      },
    };

    const mockOrderResponse = {
      id: 'order-123',
      userId: 'user-456',
      orderNumber: 'ORD-1234567890',
      status: 'PENDING',
      subtotal: 100,
      tax: 13,
      shipping: 10,
      discount: 0,
      grandTotal: 123,
      items: [
        {
          id: 'item-1',
          orderId: 'order-123',
          productId: 'prod-1',
          productName: 'Product 1',
          price: 100,
          quantity: 1,
          subtotal: 100,
        },
      ],
    };

    it('should create an order successfully', async () => {
      mockPrisma.order.create.mockResolvedValue(mockOrderResponse);

      const result = await orderRepository.createOrder(orderData);

      expect(mockPrisma.order.create).toHaveBeenCalledWith({
        data: orderData,
        include: {
          items: true,
        },
      });
      expect(result).toEqual(mockOrderResponse);
    });

    it('should include order items in the response', async () => {
      mockPrisma.order.create.mockResolvedValue(mockOrderResponse);

      const result = await orderRepository.createOrder(orderData);

      expect(mockPrisma.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          include: {
            items: true,
          },
        })
      );
      expect(result.items).toHaveLength(1);
    });

    it('should pass order data to Prisma create method', async () => {
      mockPrisma.order.create.mockResolvedValue(mockOrderResponse);

      await orderRepository.createOrder(orderData);

      expect(mockPrisma.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: orderData,
        })
      );
    });

    it('should handle database errors', async () => {
      const dbError = new Error('Database connection failed');
      mockPrisma.order.create.mockRejectedValue(dbError);

      await expect(orderRepository.createOrder(orderData)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should return order with correct structure', async () => {
      mockPrisma.order.create.mockResolvedValue(mockOrderResponse);

      const result = await orderRepository.createOrder(orderData);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('userId');
      expect(result).toHaveProperty('orderNumber');
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('subtotal');
      expect(result).toHaveProperty('tax');
      expect(result).toHaveProperty('shipping');
      expect(result).toHaveProperty('discount');
      expect(result).toHaveProperty('grandTotal');
      expect(result).toHaveProperty('items');
    });

    it('should preserve all order data fields', async () => {
      mockPrisma.order.create.mockResolvedValue(mockOrderResponse);

      const result = await orderRepository.createOrder(orderData);

      expect(result.id).toBe('order-123');
      expect(result.userId).toBe('user-456');
      expect(result.orderNumber).toBe('ORD-1234567890');
      expect(result.status).toBe('PENDING');
      expect(result.subtotal).toBe(100);
      expect(result.tax).toBe(13);
      expect(result.shipping).toBe(10);
      expect(result.discount).toBe(0);
      expect(result.grandTotal).toBe(123);
    });
  });
});

