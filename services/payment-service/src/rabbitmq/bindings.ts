import { getRabbitMQChannel } from "./connection";
import { Exchanges } from "./exchanges";
import { Queues } from "./queues";
import { RoutingKeys } from "./routingKeys";

export async function setupBindings() {
  const channel = getRabbitMQChannel();

  await channel.bindQueue(
    Queues.ORDER,
    Exchanges.USER,
    RoutingKeys.ORDER_CREATED
  );

  await channel.bindQueue(
    Queues.PAYMENT,
    Exchanges.PAYMENT,
    RoutingKeys.PAYMENT_COMPLETED
  );

  await channel.bindQueue(
    Queues.PAYMENT,
    Exchanges.PAYMENT,
    RoutingKeys.PAYMENT_FAILED
  );

  console.log("RabbitMQ bindings created");
}