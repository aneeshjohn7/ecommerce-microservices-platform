import { getRabbitMQChannel } from './connection';
import { Queues } from './queues';
import { sendVerificationEmail } from '../services/email.service';

export async function startConsumer() {
  console.log('1. startConsumer() called');

  const channel = getRabbitMQChannel();

  console.log('2. Got RabbitMQ channel');

  // Consumer for user registration emails
  await channel.consume(Queues.EMAIL, async (message) => {
    console.log('4. consume callback executed (user event)');

    if (!message) {
      return;
    }

    try {
      const event = JSON.parse(message.content.toString());

      console.log('UserRegistered event received:', event);

      await sendVerificationEmail(event.email, event.verificationToken);

      channel.ack(message);
    } catch (error) {
      console.error('Error processing user event:', error);

      channel.nack(message, false, false);
    }
  });

  // Consumer for payment events
  await channel.consume(Queues.PAYMENT, async (message) => {
    console.log('Payment event consumer callback executed');

    if (!message) {
      return;
    }

    try {
      const event = JSON.parse(message.content.toString());

      console.log('Payment event received:', event);

      // Handle order.created events from order-service
      if (event.type === 'order.created') {
        console.log('Order confirmation email would be sent for:', event.orderId);
        // TODO: Send order confirmation email
        // await sendOrderConfirmationEmail(event.email, event.orderId);
      }

      // Handle payment.completed events from payment-service
      if (event.type === 'payment.completed') {
        console.log('Payment confirmation email would be sent for:', event.paymentId);
        // TODO: Send payment confirmation email
        // await sendPaymentConfirmationEmail(event.email, event.paymentId);
      }

      // Handle payment.failed events from payment-service
      if (event.type === 'payment.failed') {
        console.log('Payment failed email would be sent for:', event.paymentId);
        // TODO: Send payment failure notification email
        // await sendPaymentFailureEmail(event.email, event.paymentId, event.reason);
      }

      channel.ack(message);
    } catch (error) {
      console.error('Error processing payment event:', error);

      channel.nack(message, false, false);
    }
  });

  console.log(`Email worker consuming from ${Queues.EMAIL} and ${Queues.PAYMENT}`);
}

