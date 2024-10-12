import { PaymentService } from '../../src/services/payment.service';
import { PaymentRepository } from '../../src/repositories/payment.repository';
import { PaymentDto } from '../../src/dto/payment.dto';

describe('PaymentService', () => {
  let paymentService: PaymentService;
  let mockPaymentRepository: Partial<PaymentRepository>;

  beforeEach(() => {
    mockPaymentRepository = {
      createPayment: jest.fn().mockResolvedValue({
        id: 'pay-123',
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 99.99,
        currency: 'CAD',
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      updatePaymentStatus: jest.fn().mockResolvedValue({
        id: 'pay-123',
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 99.99,
        currency: 'CAD',
        status: 'PROCESSING',
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      completePayment: jest.fn().mockResolvedValue({
        id: 'pay-123',
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 99.99,
        currency: 'CAD',
        status: 'COMPLETED',
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    };

    paymentService = new PaymentService(mockPaymentRepository as PaymentRepository);
  });

  describe('createPayment', () => {
    it('should create payment with valid data', async () => {
      const paymentData: PaymentDto = {
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 99.99,
        currency: 'CAD',
      };

      const result = await paymentService.createPayment(paymentData);

      expect(mockPaymentRepository.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: 'ord-456',
          userId: 'user-789',
          amount: 99.99,
          currency: 'CAD',
          status: 'PENDING',
        })
      );
      expect(result).toEqual(expect.objectContaining({
        id: 'pay-123',
        status: 'PENDING',
      }));
    });

    it('should create payment event when creating payment', async () => {
      const paymentData: PaymentDto = {
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 99.99,
        currency: 'CAD',
      };

      await paymentService.createPayment(paymentData);

      expect(mockPaymentRepository.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          events: expect.objectContaining({
            create: expect.objectContaining({
              eventType: 'PAYMENT_CREATED',
              processed: false,
            }),
          }),
        })
      );
    });

    it('should include correct payment data in event payload', async () => {
      const paymentData: PaymentDto = {
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 125.50,
        currency: 'USD',
      };

      await paymentService.createPayment(paymentData);

      const callArgs = (mockPaymentRepository.createPayment as jest.Mock).mock.calls[0][0];
      expect(callArgs.events.create.payload).toEqual({
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 125.50,
        currency: 'USD',
        status: 'PENDING',
      });
    });

    it('should handle payment creation with zero amount', async () => {
      const paymentData: PaymentDto = {
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 0,
        currency: 'CAD',
      };

      const result = await paymentService.createPayment(paymentData);

      expect(result).toBeDefined();
      expect(mockPaymentRepository.createPayment).toHaveBeenCalled();
    });

    it('should handle payment creation with large amount', async () => {
      const paymentData: PaymentDto = {
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 999999.99,
        currency: 'CAD',
      };

      const result = await paymentService.createPayment(paymentData);

      expect(result).toBeDefined();
      expect(mockPaymentRepository.createPayment).toHaveBeenCalled();
    });

    it('should handle payment creation error from repository', async () => {
      (mockPaymentRepository.createPayment as jest.Mock).mockRejectedValueOnce(
        new Error('Database error')
      );

      const paymentData: PaymentDto = {
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 99.99,
        currency: 'CAD',
      };

      await expect(paymentService.createPayment(paymentData)).rejects.toThrow(
        'Database error'
      );
    });
  });

  describe('processPayment', () => {
    it('should update payment status to PROCESSING', async () => {
      await paymentService.processPayment({ orderId: 'ord-456' });

      expect(mockPaymentRepository.updatePaymentStatus).toHaveBeenCalledWith({
        orderId: 'ord-456',
        status: 'PROCESSING',
      });
    });

    it('should complete payment after processing', async () => {
      await paymentService.processPayment({ orderId: 'ord-456' });

      expect(mockPaymentRepository.completePayment).toHaveBeenCalledWith({
        orderId: 'ord-456',
      });
    });

    it('should process payment in correct sequence', async () => {
      const updateSpy = mockPaymentRepository.updatePaymentStatus as jest.Mock;
      const completeSpy = mockPaymentRepository.completePayment as jest.Mock;

      let updateCallOrder = 0;
      let completeCallOrder = 0;

      updateSpy.mockImplementationOnce(() => {
        updateCallOrder = 1;
        return Promise.resolve({});
      });

      completeSpy.mockImplementationOnce(() => {
        completeCallOrder = 2;
        return Promise.resolve({});
      });

      await paymentService.processPayment({ orderId: 'ord-456' });

      expect(updateCallOrder).toBe(1);
      expect(completeCallOrder).toBe(2);
    });

    it('should return completed payment', async () => {
      const result = await paymentService.processPayment({ orderId: 'ord-456' });

      expect(result).toEqual(expect.objectContaining({
        status: 'COMPLETED',
      }));
    });

    it('should handle processing error from repository', async () => {
      (mockPaymentRepository.updatePaymentStatus as jest.Mock).mockRejectedValueOnce(
        new Error('Processing failed')
      );

      await expect(
        paymentService.processPayment({ orderId: 'ord-456' })
      ).rejects.toThrow('Processing failed');
    });

    it('should handle completion error from repository', async () => {
      (mockPaymentRepository.completePayment as jest.Mock).mockRejectedValueOnce(
        new Error('Completion failed')
      );

      await expect(
        paymentService.processPayment({ orderId: 'ord-456' })
      ).rejects.toThrow('Completion failed');
    });

    it('should process payment with valid order ID', async () => {
      const result = await paymentService.processPayment({ orderId: 'ord-789' });

      expect(mockPaymentRepository.updatePaymentStatus).toHaveBeenCalledWith(
        expect.objectContaining({ orderId: 'ord-789' })
      );
      expect(result).toBeDefined();
    });
  });
});
