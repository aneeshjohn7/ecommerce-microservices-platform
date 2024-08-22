import { PaymentDto } from '../dto/payment.dto';
import { PaymentRepository } from '../repositories/payment.repository';

export class PaymentService {
  constructor(
    private paymentRepository: PaymentRepository,
  ) {}

  async createPayment(paymentData: PaymentDto) {

    console.log('Creating payment with data:', paymentData);


    return this.paymentRepository.createPayment({
      orderId: paymentData.orderId,
      userId: paymentData.userId,
      amount: paymentData.amount,
      currency: paymentData.currency,
      status: 'PENDING',

      events: {
        create: {
            eventType: 'PAYMENT_CREATED',   
            payload: {
              orderId: paymentData.orderId,
              userId: paymentData.userId,
              amount: paymentData.amount,
              currency: paymentData.currency,
              status: 'PENDING',
            },
            processed: false,
            createdAt: new Date(),
        },
      },

    });

  }
  async processPayment(paymentData: { orderId: string }) {
    
    // 1. Change payment status to PROCESSING
    await this.paymentRepository.updatePaymentStatus({
      orderId: paymentData.orderId,
      status: 'PROCESSING',
    });

    // 2. Simulate async payment processing delay
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate async payment processing delay

    // 3. Change payment status to COMPLETED
    return this.paymentRepository.completePayment({
      orderId: paymentData.orderId,
    });
  }
}   