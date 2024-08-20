import { getRabbitMQChannel } from "./connection";

export const Queues = {
  ORDER: "order.queue",
  PAYMENT: "payment.queue",
};

export async function setupQueues() {
  const channel = getRabbitMQChannel();

  await channel.assertQueue(Queues.ORDER, {
    durable: true,
  });

  await channel.assertQueue(Queues.PAYMENT, {
    durable: true,
  });

  console.log("RabbitMQ payment queues created");
}