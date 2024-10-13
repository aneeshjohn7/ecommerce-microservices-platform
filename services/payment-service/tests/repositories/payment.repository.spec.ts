import { PaymentRepository } from '../../src/repositories/payment.repository';
import { Prisma } from '@prisma/client';

describe('PaymentRepository', () => {
  let paymentRepository: PaymentRepository;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      payment: {
        create: jest.fn().mockResolvedValue({
          id: 'pay-123',
          orderId: 'ord-456',
          userId: 'user-789',
          amount: 99.99,
          currency: 'CAD',
          status: 'PENDING',
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
        findFirst: jest.fn().mockResolvedValue({
          id: 'pay-123',
          orderId: 'ord-456',
          userId: 'user-789',
          amount: 99.99,
          currency: 'CAD',
          status: 'PENDING',
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
        update: jest.fn().mockResolvedValue({
          id: 'pay-123',
          orderId: 'ord-456',
          userId: 'user-789',
          amount: 99.99,
          currency: 'CAD',
          status: 'PROCESSING',
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      },
      paymentEvent: {
        create: jest.fn().mockResolvedValue({
          id: 'evt-123',
          paymentId: 'pay-123',
          eventType: 'PAYMENT_COMPLETED',
          payload: {},
          processed: false,
          createdAt: new Date(),
        }),
      },
      $transaction: jest.fn().mockImplementation(async (callback) => {
        return callback(mockPrisma);
      }),
    };

    paymentRepository = new PaymentRepository(mockPrisma);
  });

  describe('createPayment', () => {
    it('should create payment with valid data', async () => {
      const paymentData: Prisma.PaymentCreateInput = {
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 99.99,
        currency: 'CAD',
        status: 'PENDING',
      };

      const result = await paymentRepository.createPayment(paymentData);

      expect(mockPrisma.payment.create).toHaveBeenCalledWith({
        data: paymentData,
      });
      expect(result).toEqual(expect.objectContaining({
        id: 'pay-123',
        status: 'PENDING',
      }));
    });

    it('should create payment with events', async () => {
      const paymentData: Prisma.PaymentCreateInput = {
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 99.99,
        currency: 'CAD',
        status: 'PENDING',
        events: {
          create: {
            eventType: 'PAYMENT_CREATED',
            payload: {},
            processed: false,
          },
        },
      };

      await paymentRepository.createPayment(paymentData);

      expect(mockPrisma.payment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          events: expect.objectContaining({
            create: expect.objectContaining({
              eventType: 'PAYMENT_CREATED',
            }),
          }),
        }),
      });
    });

    it('should handle database error on create', async () => {
      (mockPrisma.payment.create as jest.Mock).mockRejectedValueOnce(
        new Error('Database error')
      );

      const paymentData: Prisma.PaymentCreateInput = {
        orderId: 'ord-456',
        userId: 'user-789',
        amount: 99.99,
        currency: 'CAD',
        status: 'PENDING',
      };

      await expect(paymentRepository.createPayment(paymentData)).rejects.toThrow(
        'Database error'
      );
    });
  });

  describe('updatePaymentStatus', () => {
    it('should update payment status', async () => {
      const result = await paymentRepository.updatePaymentStatus({
        orderId: 'ord-456',
        status: 'PROCESSING',
      });

      expect(mockPrisma.payment.findFirst).toHaveBeenCalledWith({
        where: { orderId: 'ord-456' },
      });
      expect(mockPrisma.payment.update).toHaveBeenCalledWith({
        where: { id: 'pay-123' },
        data: { status: 'PROCESSING' },
      });
      expect(result).toEqual(expect.objectContaining({
        status: 'PROCESSING',
      }));
    });

    it('should throw error if payment not found', async () => {
      (mockPrisma.payment.findFirst as jest.Mock).mockResolvedValueOnce(null);

      await expect(
        paymentRepository.updatePaymentStatus({
          orderId: 'invalid-order',
          status: 'PROCESSING',
        })
      ).rejects.toThrow('Payment with orderId invalid-order not found');
    });

    it('should update to COMPLETED status', async () => {
      const result = await paymentRepository.updatePaymentStatus({
        orderId: 'ord-456',
        status: 'COMPLETED',
      });

      expect(mockPrisma.payment.update).toHaveBeenCalledWith({
        where: { id: 'pay-123' },
        data: { status: 'COMPLETED' },
      });
      expect(result).toBeDefined();
    });

    it('should handle database error on update', async () => {
      (mockPrisma.payment.update as jest.Mock).mockRejectedValueOnce(
        new Error('Update failed')
      );

      await expect(
        paymentRepository.updatePaymentStatus({
          orderId: 'ord-456',
          status: 'PROCESSING',
        })
      ).rejects.toThrow('Update failed');
    });
  });

  describe('completePayment', () => {
    it('should complete payment in transaction', async () => {
      const result = await paymentRepository.completePayment({ orderId: 'ord-456' });

      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should update payment to COMPLETED status', async () => {
      await paymentRepository.completePayment({ orderId: 'ord-456' });

      expect(mockPrisma.payment.update).toHaveBeenCalledWith({
        where: { id: 'pay-123' },
        data: { status: 'COMPLETED' },
      });
    });

    it('should create PAYMENT_COMPLETED event', async () => {
      await paymentRepository.completePayment({ orderId: 'ord-456' });

      expect(mockPrisma.paymentEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            eventType: 'PAYMENT_COMPLETED',
            processed: false,
          }),
        })
      );
    });

    it('should include payment data in event payload', async () => {
      await paymentRepository.completePayment({ orderId: 'ord-456' });

      const callArgs = (mockPrisma.paymentEvent.create as jest.Mock).mock.calls[0][0];
      expect(callArgs.data.payload).toEqual(expect.objectContaining({
        orderId: 'ord-456',
        status: 'COMPLETED',
      }));
    });

    it('should throw error if payment not found', async () => {
      (mockPrisma.payment.findFirst as jest.Mock).mockResolvedValueOnce(null);

      await expect(
        paymentRepository.completePayment({ orderId: 'invalid-order' })
      ).rejects.toThrow('Payment with orderId invalid-order not found');
    });

    it('should handle transaction error', async () => {
      (mockPrisma.$transaction as jest.Mock).mockRejectedValueOnce(
        new Error('Transaction failed')
      );

      await expect(
        paymentRepository.completePayment({ orderId: 'ord-456' })
      ).rejects.toThrow('Transaction failed');
    });
  });
});
