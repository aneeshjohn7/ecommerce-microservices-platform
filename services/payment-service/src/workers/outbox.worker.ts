import { getRabbitMQChannel } from '../rabbitmq/connection';
import { Exchanges } from '../rabbitmq/exchanges';
import { fetchOutboxEvents, markEventAsProcessed } from '../rabbitmq/database/outbox.repository';
import { RoutingKeys } from '../rabbitmq/routingKeys';
export async function processOutboxEvents() {
  const channel = getRabbitMQChannel();
  // Fetch outbox events from the database
  const outboxEvents = await fetchOutboxEvents();
  for (const event of outboxEvents) {
    try {
      // Publish the event to RabbitMQ
      const message = Buffer.from(JSON.stringify(event.payload));
      const published = channel.publish(
        Exchanges.PAYMENT,
        RoutingKeys.PAYMENT_COMPLETED,
        message,   
        { persistent: true, contentType: 'application/json' },
      );
      if (published) {
        console.log('Outbox event published successfully');
        markEventAsProcessed(event.id);
      } else {
        console.error('Failed to publish outbox event - buffer full');
      }
    } catch (error) {
      console.error('Failed to publish outbox event', error);
    }
  }
}
