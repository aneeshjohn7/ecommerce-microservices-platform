import prisma from "../../config/prisma";

export async function fetchOutboxEvents() {
  return prisma.paymentEvent.findMany({
    where: { processed: false },
    take: 100,
    orderBy: { createdAt: "asc" },
  });
}

export async function markEventAsProcessed(eventId: string) {
  return prisma.paymentEvent.update({
    where: { id: eventId },
    data: { processed: true },
  });
}