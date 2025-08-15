import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { BillingCycle } from './platform-invoice.entity';

export enum BillingCycleStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  SUSPENDED = 'SUSPENDED',
}

@Entity('billing_cycles')
@Index(['tenantId', 'subscriptionId'])
@Index(['nextBillingDate'])
@Index(['status'])
export class BillingCycleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  @Index()
  tenantId: string;

  @Column({ name: 'subscription_id' })
  @Index()
  subscriptionId: string;

  @Column({ name: 'cycle_type', type: 'enum', enum: BillingCycle })
  cycleType: BillingCycle;

  @Column({ name: 'cycle_number', default: 1 })
  cycleNumber: number;

  @Column({ name: 'billing_date', type: 'date' })
  billingDate: Date;

  @Column({ name: 'next_billing_date', type: 'date' })
  @Index()
  nextBillingDate: Date;

  @Column({ name: 'period_start', type: 'date' })
  periodStart: Date;

  @Column({ name: 'period_end', type: 'date' })
  periodEnd: Date;

  @Column({
    type: 'enum',
    enum: BillingCycleStatus,
    default: BillingCycleStatus.ACTIVE,
  })
  @Index()
  status: BillingCycleStatus;

  // Billing amounts for this cycle
  @Column({ name: 'base_amount', type: 'decimal', precision: 12, scale: 2 })
  baseAmount: number;

  @Column({ name: 'usage_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  usageAmount: number;

  @Column({ name: 'total_amount', type: 'decimal', precision: 12, scale: 2 })
  totalAmount: number;

  // Usage tracking for this cycle
  @Column({ name: 'usage_tracked', type: 'jsonb', nullable: true })
  usageTracked: {
    users: { current: number; limit: number; overage?: number };
    bookings: { current: number; limit: number; overage?: number };
    storage: { currentGB: number; limitGB: number; overage?: number };
    apiCalls: { current: number; limit: number; overage?: number };
    customMetrics?: Record<string, { current: number; limit: number; overage?: number }>;
  };

  // Invoice reference when generated
  @Column({ name: 'invoice_id', nullable: true })
  invoiceId: string;

  @Column({ name: 'invoice_generated_at', type: 'timestamp', nullable: true })
  invoiceGeneratedAt: Date;

  // Payment tracking
  @Column({ name: 'is_paid', default: false })
  isPaid: boolean;

  @Column({ name: 'paid_at', type: 'timestamp', nullable: true })
  paidAt: Date;

  @Column({ name: 'payment_due_date', type: 'date' })
  paymentDueDate: Date;

  // Retry and failure information
  @Column({ name: 'billing_attempts', default: 0 })
  billingAttempts: number;

  @Column({ name: 'last_billing_attempt', type: 'timestamp', nullable: true })
  lastBillingAttempt: Date;

  @Column({ name: 'billing_failure_reason', nullable: true })
  billingFailureReason: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Virtual properties
  get isOverdue(): boolean {
    return !this.isPaid && new Date() > this.paymentDueDate;
  }

  get daysUntilDue(): number {
    const now = new Date();
    const diffTime = this.paymentDueDate.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  get hasUsageOverage(): boolean {
    if (!this.usageTracked) return false;
    return Object.values(this.usageTracked).some(metric => {
      if (!metric || typeof metric !== 'object') return false;
      const typedMetric = metric as { current: number; limit: number; overage?: number };
      return typedMetric.overage !== undefined && typedMetric.overage > 0;
    });
  }

  get totalOverageAmount(): number {
    return Number(this.usageAmount);
  }
}