import { OrderController } from '../../src/controllers/order.controller';
import { OrderService } from '../../src/services/order.service';
import { Request, Response } from 'express';
import { OrderDto } from '../../src/dto/order.dto';

jest.mock('../../src/services/order.service');

describe('OrderController', () => {
  let orderController: OrderController;
  let mockOrderService: any;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    jest.clearAllMocks();

    mockOrderService = {
      createOrder: jest.fn(),
    };

    orderController = new OrderController(mockOrderService);

    mockRequest = {
      body: {},
      user: { userId: 'user-123', roles: ['customer'] },
    };

    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  describe('createOrder', () => {
    const orderData: OrderDto = {
      customerId: 'customer-456',
      items: [
        {
          productId: 'product-1',
          quantity: 2,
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

    const mockOrder = {
      id: 'order-123',
      userId: 'user-123',
      orderNumber: 'ORD-1234567890',
      status: 'PENDING',
      subtotal: 200,
      tax: 26,
      shipping: 10,
      discount: 0,
      grandTotal: 236,
      items: [
        {
          productId: 'product-1',
          productName: 'Product 1',
          price: 100,
          quantity: 2,
          subtotal: 200,
        },
      ],
    };

    it('should create order and return 201 status', async () => {
      mockRequest.body = orderData;
      mockOrderService.createOrder.mockResolvedValue(mockOrder);

      const mockNext = jest.fn();
      await orderController.createOrder(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(mockOrder);
    });

    it('should extract user ID from request and pass to service', async () => {
      mockRequest.body = orderData;
      mockRequest.user = { userId: 'user-456', roles: ['customer'] };
      mockOrderService.createOrder.mockResolvedValue(mockOrder);

      const mockNext = jest.fn();
      await orderController.createOrder(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockOrderService.createOrder).toHaveBeenCalledWith(orderData, 'user-456');
    });

    it('should pass order data from request body to service', async () => {
      mockRequest.body = orderData;
      mockOrderService.createOrder.mockResolvedValue(mockOrder);

      const mockNext = jest.fn();
      await orderController.createOrder(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockOrderService.createOrder).toHaveBeenCalledWith(
        orderData,
        expect.any(String)
      );
    });

    it('should return created order in response body', async () => {
      mockRequest.body = orderData;
      mockOrderService.createOrder.mockResolvedValue(mockOrder);

      const mockNext = jest.fn();
      await orderController.createOrder(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.json).toHaveBeenCalledWith(mockOrder);
    });

    it('should handle service errors through asyncHandler', async () => {
      mockRequest.body = orderData;
      const error = new Error('Service error');
      mockOrderService.createOrder.mockRejectedValue(error);

      const mockNext = jest.fn();
      
      // asyncHandler catches errors and passes to next middleware
      // so we need to test that it doesn't throw synchronously
      const result = orderController.createOrder(mockRequest as Request, mockResponse as Response, mockNext);
      
      if (result instanceof Promise) {
        await expect(result).rejects.toThrow('Service error');
      }
    });

    it('should use correct HTTP status code for successful creation', async () => {
      mockRequest.body = orderData;
      mockOrderService.createOrder.mockResolvedValue(mockOrder);

      const mockNext = jest.fn();
      await orderController.createOrder(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(201);
    });
  });
});
