import { getRabbitMQChannel } from "./connection";

export const Queues = {
  EMAIL: "email.queue",
  PAYMENT: "email.payment.queue",
};

export async function setupQueues() {
  const channel = getRabbitMQChannel();

  await channel.assertQueue(Queues.EMAIL, {
    durable: true,
  });

  await channel.assertQueue(Queues.PAYMENT, {
    durable: true,
  });

  console.log("RabbitMQ queues created");
}