import { startConsumer } from '../../src/rabbitmq/consumer';
import { getRabbitMQChannel } from '../../src/rabbitmq/connection';
import { Queues } from '../../src/rabbitmq/queues';
import { sendVerificationEmail } from '../../src/services/email.service';

jest.mock('../../src/rabbitmq/connection');
jest.mock('../../src/services/email.service');

describe('RabbitMQ Consumer', () => {
  let mockChannel: any;
  let mockConsume: jest.Mock;
  let mockAck: jest.Mock;
  let mockNack: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    mockAck = jest.fn();
    mockNack = jest.fn();
    mockConsume = jest.fn();

    mockChannel = {
      consume: mockConsume,
      ack: mockAck,
      nack: mockNack,
    };

    (getRabbitMQChannel as jest.Mock).mockReturnValue(mockChannel);
    (sendVerificationEmail as jest.Mock).mockResolvedValue(undefined);
  });

  describe('startConsumer', () => {
    it('should setup consumers for EMAIL and PAYMENT queues', async () => {
      mockConsume.mockResolvedValue(undefined);

      await startConsumer();

      expect(mockConsume).toHaveBeenCalledTimes(2);
      expect(mockConsume).toHaveBeenNthCalledWith(1, Queues.EMAIL, expect.any(Function));
      expect(mockConsume).toHaveBeenNthCalledWith(2, Queues.PAYMENT, expect.any(Function));
    });

    it('should process user registration email messages correctly', async () => {
      let emailCallback: any;
      mockConsume.mockImplementation((queue, callback) => {
        if (queue === Queues.EMAIL) {
          emailCallback = callback;
        }
        return Promise.resolve();
      });

      await startConsumer();

      const mockMessage = {
        content: Buffer.from(JSON.stringify({
          type: 'user.registered',
          email: 'newuser@example.com',
          verificationToken: 'token-123',
        })),
      };

      await emailCallback(mockMessage);

      expect(sendVerificationEmail).toHaveBeenCalledWith('newuser@example.com', 'token-123');
      expect(mockAck).toHaveBeenCalledWith(mockMessage);
    });

    it('should handle null messages in EMAIL queue gracefully', async () => {
      let emailCallback: any;
      mockConsume.mockImplementation((queue, callback) => {
        if (queue === Queues.EMAIL) {
          emailCallback = callback;
        }
        return Promise.resolve();
      });

      await startConsumer();

      await emailCallback(null);

      expect(sendVerificationEmail).not.toHaveBeenCalled();
      expect(mockAck).not.toHaveBeenCalled();
      expect(mockNack).not.toHaveBeenCalled();
    });

    it('should nack message on email sending error', async () => {
      let emailCallback: any;
      mockConsume.mockImplementation((queue, callback) => {
        if (queue === Queues.EMAIL) {
          emailCallback = callback;
        }
        return Promise.resolve();
      });

      (sendVerificationEmail as jest.Mock).mockRejectedValueOnce(new Error('Email send failed'));

      await startConsumer();

      const mockMessage = {
        content: Buffer.from(JSON.stringify({
          type: 'user.registered',
          email: 'user@example.com',
          verificationToken: 'token-456',
        })),
      };

      await emailCallback(mockMessage);

      expect(mockNack).toHaveBeenCalledWith(mockMessage, false, false);
      expect(mockAck).not.toHaveBeenCalled();
    });

    it('should nack message on JSON parse error', async () => {
      let emailCallback: any;
      mockConsume.mockImplementation((queue, callback) => {
        if (queue === Queues.EMAIL) {
          emailCallback = callback;
        }
        return Promise.resolve();
      });

      await startConsumer();

      const mockMessage = {
        content: Buffer.from('invalid-json'),
      };

      await emailCallback(mockMessage);

      expect(mockNack).toHaveBeenCalledWith(mockMessage, false, false);
      expect(mockAck).not.toHaveBeenCalled();
    });

    it('should process order.created payment events', async () => {
      let paymentCallback: any;
      mockConsume.mockImplementation((queue, callback) => {
        if (queue === Queues.PAYMENT) {
          paymentCallback = callback;
        }
        return Promise.resolve();
      });

      await startConsumer();

      const mockMessage = {
        content: Buffer.from(JSON.stringify({
          type: 'order.created',
          orderId: 'order-123',
          email: 'customer@example.com',
        })),
      };

      await paymentCallback(mockMessage);

      expect(mockAck).toHaveBeenCalledWith(mockMessage);
    });

    it('should process payment.completed payment events', async () => {
      let paymentCallback: any;
      mockConsume.mockImplementation((queue, callback) => {
        if (queue === Queues.PAYMENT) {
          paymentCallback = callback;
        }
        return Promise.resolve();
      });

      await startConsumer();

      const mockMessage = {
        content: Buffer.from(JSON.stringify({
          type: 'payment.completed',
          paymentId: 'payment-123',
          email: 'customer@example.com',
        })),
      };

      await paymentCallback(mockMessage);

      expect(mockAck).toHaveBeenCalledWith(mockMessage);
    });

    it('should process payment.failed payment events', async () => {
      let paymentCallback: any;
      mockConsume.mockImplementation((queue, callback) => {
        if (queue === Queues.PAYMENT) {
          paymentCallback = callback;
        }
        return Promise.resolve();
      });

      await startConsumer();

      const mockMessage = {
        content: Buffer.from(JSON.stringify({
          type: 'payment.failed',
          paymentId: 'payment-456',
          email: 'customer@example.com',
          reason: 'Insufficient funds',
        })),
      };

      await paymentCallback(mockMessage);

      expect(mockAck).toHaveBeenCalledWith(mockMessage);
    });

    it('should handle null messages in PAYMENT queue gracefully', async () => {
      let paymentCallback: any;
      mockConsume.mockImplementation((queue, callback) => {
        if (queue === Queues.PAYMENT) {
          paymentCallback = callback;
        }
        return Promise.resolve();
      });

      await startConsumer();

      await paymentCallback(null);

      expect(mockAck).not.toHaveBeenCalled();
      expect(mockNack).not.toHaveBeenCalled();
    });

    it('should nack payment message on error', async () => {
      let paymentCallback: any;
      mockConsume.mockImplementation((queue, callback) => {
        if (queue === Queues.PAYMENT) {
          paymentCallback = callback;
        }
        return Promise.resolve();
      });

      await startConsumer();

      const mockMessage = {
        content: Buffer.from('invalid-json'),
      };

      await paymentCallback(mockMessage);

      expect(mockNack).toHaveBeenCalledWith(mockMessage, false, false);
      expect(mockAck).not.toHaveBeenCalled();
    });
  });
});
