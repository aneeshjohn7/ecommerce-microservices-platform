import { getRabbitMQChannel } from '../../src/rabbitmq/connection';
import { startConsumer } from '../../src/rabbitmq/payment.consumer';
import { PaymentService } from '../../src/services/payment.service';
import { PaymentRepository } from '../../src/repositories/payment.repository';
import { Queues } from '../../src/rabbitmq/queues';
import { PrismaClient } from '@prisma/client';

jest.mock('../../src/rabbitmq/connection');
jest.mock('../../src/services/payment.service');
jest.mock('../../src/repositories/payment.repository');
jest.mock('@prisma/client');

describe('PaymentConsumer', () => {
  let mockChannel: any;
  let mockMessage: any;
  let mockPrisma: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockMessage = {
      content: Buffer.from(JSON.stringify({
        orderId: 'ord-123',
        userId: 'user-456',
        grandTotal: 99.99,
      })),
    };

    mockChannel = {
      consume: jest.fn((queue, callback) => {
        mockChannel.callback = callback;
        return Promise.resolve();
      }),
      ack: jest.fn(),
      nack: jest.fn(),
    };

    (getRabbitMQChannel as jest.Mock).mockReturnValue(mockChannel);

    mockPrisma = {
      $disconnect: jest.fn(),
    };
    (PrismaClient as jest.Mock).mockImplementation(() => mockPrisma);
  });

  describe('startConsumer', () => {
    it('should get rabbitmq channel', async () => {
      await startConsumer();

      expect(getRabbitMQChannel).toHaveBeenCalled();
    });

    it('should consume from ORDER queue', async () => {
      await startConsumer();

      expect(mockChannel.consume).toHaveBeenCalledWith(
        Queues.ORDER,
        expect.any(Function)
      );
    });

    it('should process order created event', async () => {
      const mockCreatePayment = jest.fn().mockResolvedValue({});
      const mockProcessPayment = jest.fn().mockResolvedValue({});

      (PaymentService as jest.Mock).mockImplementation(() => ({
        createPayment: mockCreatePayment,
        processPayment: mockProcessPayment,
      }));

      await startConsumer();

      await mockChannel.callback(mockMessage);

      expect(mockCreatePayment).toHaveBeenCalledWith({
        orderId: 'ord-123',
        userId: 'user-456',
        amount: 99.99,
        currency: 'CAD',
      });
    });

    it('should process payment after creating payment', async () => {
      const mockCreatePayment = jest.fn().mockResolvedValue({});
      const mockProcessPayment = jest.fn().mockResolvedValue({});

      (PaymentService as jest.Mock).mockImplementation(() => ({
        createPayment: mockCreatePayment,
        processPayment: mockProcessPayment,
      }));

      await startConsumer();
      await mockChannel.callback(mockMessage);

      expect(mockProcessPayment).toHaveBeenCalledWith({
        orderId: 'ord-123',
      });
    });

    it('should acknowledge message on success', async () => {
      const mockCreatePayment = jest.fn().mockResolvedValue({});
      const mockProcessPayment = jest.fn().mockResolvedValue({});

      (PaymentService as jest.Mock).mockImplementation(() => ({
        createPayment: mockCreatePayment,
        processPayment: mockProcessPayment,
      }));

      await startConsumer();
      await mockChannel.callback(mockMessage);

      expect(mockChannel.ack).toHaveBeenCalledWith(mockMessage);
    });

    it('should reject message on payment creation error', async () => {
      const mockCreatePayment = jest.fn().mockRejectedValueOnce(
        new Error('Payment creation failed')
      );

      (PaymentService as jest.Mock).mockImplementation(() => ({
        createPayment: mockCreatePayment,
      }));

      await startConsumer();
      await mockChannel.callback(mockMessage);

      expect(mockChannel.nack).toHaveBeenCalledWith(mockMessage, false, false);
    });

    it('should reject message on payment processing error', async () => {
      const mockCreatePayment = jest.fn().mockResolvedValue({});
      const mockProcessPayment = jest.fn().mockRejectedValueOnce(
        new Error('Payment processing failed')
      );

      (PaymentService as jest.Mock).mockImplementation(() => ({
        createPayment: mockCreatePayment,
        processPayment: mockProcessPayment,
      }));

      await startConsumer();
      await mockChannel.callback(mockMessage);

      expect(mockChannel.nack).toHaveBeenCalledWith(mockMessage, false, false);
    });

    it('should handle null message', async () => {
      await startConsumer();

      const result = await mockChannel.callback(null);

      expect(result).toBeUndefined();
      expect(mockChannel.ack).not.toHaveBeenCalled();
      expect(mockChannel.nack).not.toHaveBeenCalled();
    });

    it('should extract grand total as amount', async () => {
      const mockCreatePayment = jest.fn().mockResolvedValue({});
      const mockProcessPayment = jest.fn().mockResolvedValue({});

      (PaymentService as jest.Mock).mockImplementation(() => ({
        createPayment: mockCreatePayment,
        processPayment: mockProcessPayment,
      }));

      await startConsumer();
      await mockChannel.callback(mockMessage);

      expect(mockCreatePayment).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 99.99,
        })
      );
    });

    it('should use CAD as default currency', async () => {
      const mockCreatePayment = jest.fn().mockResolvedValue({});
      const mockProcessPayment = jest.fn().mockResolvedValue({});

      (PaymentService as jest.Mock).mockImplementation(() => ({
        createPayment: mockCreatePayment,
        processPayment: mockProcessPayment,
      }));

      await startConsumer();
      await mockChannel.callback(mockMessage);

      expect(mockCreatePayment).toHaveBeenCalledWith(
        expect.objectContaining({
          currency: 'CAD',
        })
      );
    });

    it('should handle invalid JSON in message', async () => {
      const invalidMessage = {
        content: Buffer.from('invalid json'),
      };

      await startConsumer();
      await mockChannel.callback(invalidMessage);

      expect(mockChannel.nack).toHaveBeenCalledWith(invalidMessage, false, false);
    });

    it('should create new PaymentService instance', async () => {
      const mockCreatePayment = jest.fn().mockResolvedValue({});
      const mockProcessPayment = jest.fn().mockResolvedValue({});

      (PaymentService as jest.Mock).mockImplementation(() => ({
        createPayment: mockCreatePayment,
        processPayment: mockProcessPayment,
      }));

      await startConsumer();
      await mockChannel.callback(mockMessage);

      expect(PaymentService).toHaveBeenCalled();
    });
  });
});
