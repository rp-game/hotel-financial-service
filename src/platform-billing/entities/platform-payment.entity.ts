import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

export enum PaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
}

export enum PaymentMethod {
  CREDIT_CARD = 'CREDIT_CARD',
  BANK_TRANSFER = 'BANK_TRANSFER',
  PAYPAL = 'PAYPAL',
  STRIPE = 'STRIPE',
  MANUAL = 'MANUAL',
  ACH = 'ACH',
}

@Entity('platform_payments')
@Index(['tenantId', 'paymentDate'])
@Index(['invoiceId'])
@Index(['status', 'paymentDate'])
export class PlatformPayment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  @Index()
  tenantId: string;

  @Column({ name: 'invoice_id' })
  @Index()
  invoiceId: string;

  @Column({ name: 'payment_reference', unique: true })
  paymentReference: string;

  @Column({ name: 'amount', type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ name: 'currency', length: 3, default: 'USD' })
  currency: string;

  @Column({ name: 'payment_method', type: 'enum', enum: PaymentMethod })
  paymentMethod: PaymentMethod;

  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  @Index()
  status: PaymentStatus;

  @Column({ name: 'payment_date', type: 'timestamp' })
  @Index()
  paymentDate: Date;

  @Column({ name: 'processed_date', type: 'timestamp', nullable: true })
  processedDate: Date;

  // Payment gateway information
  @Column({ name: 'gateway', nullable: true })
  gateway: string;

  @Column({ name: 'gateway_transaction_id', nullable: true })
  gatewayTransactionId: string;

  @Column({ name: 'gateway_response', type: 'jsonb', nullable: true })
  gatewayResponse: Record<string, any>;

  // Payment details
  @Column({ name: 'payment_details', type: 'jsonb', nullable: true })
  paymentDetails: {
    cardLast4?: string;
    cardBrand?: string;
    bankName?: string;
    accountLast4?: string;
    paypalEmail?: string;
    description?: string;
  };

  // Fees and charges
  @Column({ name: 'processing_fee', type: 'decimal', precision: 12, scale: 2, default: 0 })
  processingFee: number;

  @Column({ name: 'net_amount', type: 'decimal', precision: 12, scale: 2 })
  netAmount: number;

  // Refund information
  @Column({ name: 'refunded_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  refundedAmount: number;

  @Column({ name: 'refund_reason', nullable: true })
  refundReason: string;

  @Column({ name: 'refunded_at', type: 'timestamp', nullable: true })
  refundedAt: Date;

  // Retry and failure information
  @Column({ name: 'attempt_count', default: 1 })
  attemptCount: number;

  @Column({ name: 'failure_reason', nullable: true })
  failureReason: string;

  @Column({ name: 'next_retry_at', type: 'timestamp', nullable: true })
  nextRetryAt: Date;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Virtual properties
  get isSuccessful(): boolean {
    return this.status === PaymentStatus.COMPLETED;
  }

  get isFailed(): boolean {
    return this.status === PaymentStatus.FAILED || this.status === PaymentStatus.CANCELLED;
  }

  get canRefund(): boolean {
    return this.status === PaymentStatus.COMPLETED && 
           this.refundedAmount < this.amount;
  }

  get availableRefundAmount(): number {
    return Number(this.amount) - Number(this.refundedAmount);
  }
}