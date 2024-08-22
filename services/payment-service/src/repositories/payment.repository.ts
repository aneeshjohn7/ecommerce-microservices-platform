import { Prisma, PrismaClient } from '@prisma/client';
export class PaymentRepository {
    constructor(private prisma: PrismaClient) {}

    async createPayment(paymentData: Prisma.PaymentCreateInput) {
        return this.prisma.payment.create({
            data: paymentData,
        });
    }
    async updatePaymentStatus(updateData: { orderId: string; status: string }) {
        console.log('Updating payment status with data:', updateData);
        const existingPayment = await this.prisma.payment.findFirst({
            where: {
                orderId: updateData.orderId,
            },
        });

        if (!existingPayment) {
            throw new Error(`Payment with orderId ${updateData.orderId} not found`);
        }

        return this.prisma.payment.update({
            where: {
                id: existingPayment.id,
            },
            data: {
                status: updateData.status,
            },
        });

    }
    // creeate completePayment method using using Prisma $transaction and and create event for PAYMENT_COMPLETED
    async completePayment(updateData: { orderId: string }) {
        const existingPayment = await this.prisma.payment.findFirst({
            where: {
                orderId: updateData.orderId,
            },
        });

        if (!existingPayment) {
            throw new Error(`Payment with orderId ${updateData.orderId} not found`);
        }

        return this.prisma.$transaction(async (prisma) => {
            const updatedPayment = await prisma.payment.update({
                where: {
                    id: existingPayment.id,
                },
                data: {
                    status: 'COMPLETED',
                },
            });

            await prisma.paymentEvent.create({
                data: {
                    paymentId: existingPayment.id,
                    eventType: 'PAYMENT_COMPLETED',
                    payload: {
                        orderId: existingPayment.orderId,
                        userId: existingPayment.userId,
                        amount: existingPayment.amount,
                        currency: existingPayment.currency,
                        status: 'COMPLETED',
                    },
                    processed: false,
                    createdAt: new Date(),
                },
            });

            return updatedPayment;
        });
    }
    

}
