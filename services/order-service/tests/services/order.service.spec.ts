import { OrderService } from '../../src/services/order.service';
import { OrderRepository } from '../../src/repositories/order.repository';
import { CatalogService } from '../../src/services/catalog.service';
import { OrderDto } from '../../src/dto/order.dto';
import { AppError } from '../../src/errors/AppError';
import * as orderUtils from '../../src/utils/order-utils';

jest.mock('../../src/utils/order-utils');

describe('OrderService', () => {
  let orderService: OrderService;
  let mockOrderRepository: any;
  let mockCatalogService: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockOrderRepository = {
      createOrder: jest.fn(),
    };

    mockCatalogService = {
      getProducts: jest.fn(),
    };

    orderService = new OrderService(mockOrderRepository, mockCatalogService);

    (orderUtils.generateOrderNumber as jest.Mock).mockReturnValue('ORD-1234567890');
    (orderUtils.calculateTax as jest.Mock).mockReturnValue(13.0);
    (orderUtils.calculateShipping as jest.Mock).mockReturnValue(10.0);
  });

  describe('createOrder', () => {
    const userId = 'user-123';
    const orderData: OrderDto = {
      customerId: 'customer-456',
      items: [
        {
          productId: 'product-1',
          quantity: 2,
        },
        {
          productId: 'product-2',
          quantity: 1,
        },
      ],
      shippingAddress: {
        name: 'John Doe',
        phone: '555-1234',
        address: '123 Main St',
        city: 'Toronto',
        province: 'ON',
        postalCode: 'M5H 2N2',
        country: 'Canada',
      },
    };

    const mockProducts = [
      {
        id: 'product-1',
        name: 'Product 1',
        price: 100,
        status: 'ACTIVE',
      },
      {
        id: 'product-2',
        name: 'Product 2',
        price: 50,
        status: 'ACTIVE',
      },
    ];

    const mockOrderResponse = {
      id: 'order-uuid',
      userId,
      orderNumber: 'ORD-1234567890',
      status: 'PENDING',
      subtotal: 250,
      tax: 13.0,
      shipping: 10.0,
      discount: 0,
      grandTotal: 273.0,
      items: [
        {
          productId: 'product-1',
          productName: 'Product 1',
          price: 100,
          quantity: 2,
          subtotal: 200,
        },
        {
          productId: 'product-2',
          productName: 'Product 2',
          price: 50,
          quantity: 1,
          subtotal: 50,
        },
      ],
    };

    it('should create an order successfully with valid data', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      const result = await orderService.createOrder(orderData, userId);

      expect(mockCatalogService.getProducts).toHaveBeenCalledWith(['product-1', 'product-2']);
      expect(mockOrderRepository.createOrder).toHaveBeenCalled();
      expect(result).toEqual(mockOrderResponse);
    });

    it('should calculate correct subtotal from product prices and quantities', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      const createOrderCall = mockOrderRepository.createOrder.mock.calls[0][0];
      expect(createOrderCall.subtotal).toBe(250); // (100*2) + (50*1) = 250
    });

    it('should include all order items with correct details', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      const createOrderCall = mockOrderRepository.createOrder.mock.calls[0][0];
      const items = (createOrderCall.items as any).create;
      
      expect(items).toHaveLength(2);
      expect(items[0]).toMatchObject({
        productId: 'product-1',
        productName: 'Product 1',
        price: 100,
        quantity: 2,
        subtotal: 200,
      });
      expect(items[1]).toMatchObject({
        productId: 'product-2',
        productName: 'Product 2',
        price: 50,
        quantity: 1,
        subtotal: 50,
      });
    });

    it('should include shipping address in order', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      const createOrderCall = mockOrderRepository.createOrder.mock.calls[0][0];
      const shippingAddress = (createOrderCall.shippingAddress as any).create;
      
      expect(shippingAddress).toMatchObject({
        name: 'John Doe',
        phone: '555-1234',
        address: '123 Main St',
        city: 'Toronto',
        province: 'ON',
        postalCode: 'M5H 2N2',
        country: 'Canada',
      });
    });

    it('should throw error when product is not found', async () => {
      mockCatalogService.getProducts.mockResolvedValue([
        {
          id: 'product-1',
          name: 'Product 1',
          price: 100,
          status: 'ACTIVE',
        },
        // product-2 is missing
      ]);

      await expect(orderService.createOrder(orderData, userId)).rejects.toThrow(
        'Product unavailable'
      );
    });

    it('should throw error when product status is not ACTIVE', async () => {
      mockCatalogService.getProducts.mockResolvedValue([
        {
          id: 'product-1',
          name: 'Product 1',
          price: 100,
          status: 'ACTIVE',
        },
        {
          id: 'product-2',
          name: 'Product 2',
          price: 50,
          status: 'INACTIVE',
        },
      ]);

      await expect(orderService.createOrder(orderData, userId)).rejects.toThrow(
        'Product unavailable'
      );
    });

    it('should throw error when quantity is zero or negative', async () => {
      const invalidOrderData: OrderDto = {
        ...orderData,
        items: [
          {
            productId: 'product-1',
            quantity: 0,
          },
        ],
      };

      mockCatalogService.getProducts.mockResolvedValue([mockProducts[0]]);

      await expect(orderService.createOrder(invalidOrderData, userId)).rejects.toThrow(
        'Invalid quantity'
      );
    });

    it('should throw error when quantity is negative', async () => {
      const invalidOrderData: OrderDto = {
        ...orderData,
        items: [
          {
            productId: 'product-1',
            quantity: -5,
          },
        ],
      };

      mockCatalogService.getProducts.mockResolvedValue([mockProducts[0]]);

      await expect(orderService.createOrder(invalidOrderData, userId)).rejects.toThrow(
        'Invalid quantity'
      );
    });

    it('should include status history with PENDING status', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      const createOrderCall = mockOrderRepository.createOrder.mock.calls[0][0];
      const statusHistory = (createOrderCall.statusHistory as any).create;
      
      expect(statusHistory.status).toBe('PENDING');
      expect(statusHistory.changedBy).toBe(userId);
      expect(statusHistory.changedAt).toBeInstanceOf(Date);
    });

    it('should include ORDER_CREATED event', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      const createOrderCall = mockOrderRepository.createOrder.mock.calls[0][0];
      const event = (createOrderCall.events as any).create;
      
      expect(event.eventName).toBe('ORDER_CREATED');
      expect(event.payload).toHaveProperty('orderId');
      expect(event.payload).toHaveProperty('orderNumber');
      expect(event.payload).toHaveProperty('userId', userId);
      expect(event.payload).toHaveProperty('items');
    });

    it('should call tax calculation utility', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      expect(orderUtils.calculateTax).toHaveBeenCalledWith(250);
    });

    it('should call shipping calculation utility', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      expect(orderUtils.calculateShipping).toHaveBeenCalled();
    });

    it('should generate a unique order number', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      expect(orderUtils.generateOrderNumber).toHaveBeenCalled();
      
      const createOrderCall = mockOrderRepository.createOrder.mock.calls[0][0];
      expect(createOrderCall.orderNumber).toBe('ORD-1234567890');
    });

    it('should set order status to PENDING', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      const createOrderCall = mockOrderRepository.createOrder.mock.calls[0][0];
      expect(createOrderCall.status).toBe('PENDING');
    });

    it('should set discount to 0 by default', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      const createOrderCall = mockOrderRepository.createOrder.mock.calls[0][0];
      expect(createOrderCall.discount).toBe(0);
    });

    it('should calculate correct grand total (subtotal + tax + shipping - discount)', async () => {
      mockCatalogService.getProducts.mockResolvedValue(mockProducts);
      mockOrderRepository.createOrder.mockResolvedValue(mockOrderResponse);

      await orderService.createOrder(orderData, userId);

      const createOrderCall = mockOrderRepository.createOrder.mock.calls[0][0];
      // 250 + 13 + 10 - 0 = 273
      expect(createOrderCall.grandTotal).toBe(273);
    });
  });
});
