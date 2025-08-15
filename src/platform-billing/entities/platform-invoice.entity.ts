import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, OneToMany, Index } from 'typeorm';
import { PlatformInvoiceItem } from './platform-invoice-item.entity';

export enum PlatformInvoiceStatus {
  DRAFT = 'DRAFT',
  ISSUED = 'ISSUED',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
  CANCELLED = 'CANCELLED',
  FAILED = 'FAILED',
}

export enum BillingCycle {
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  YEARLY = 'YEARLY',
}

@Entity('platform_invoices')
@Index(['tenantId', 'billingPeriodStart'])
@Index(['status', 'dueDate'])
export class PlatformInvoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  @Index()
  tenantId: string;

  @Column({ name: 'invoice_number', unique: true })
  invoiceNumber: string;

  @Column({ name: 'subscription_id' })
  subscriptionId: string;

  @Column({ name: 'billing_cycle', type: 'enum', enum: BillingCycle })
  billingCycle: BillingCycle;

  @Column({ name: 'billing_period_start', type: 'date' })
  billingPeriodStart: Date;

  @Column({ name: 'billing_period_end', type: 'date' })
  billingPeriodEnd: Date;

  @Column({ name: 'issue_date', type: 'date' })
  issueDate: Date;

  @Column({ name: 'due_date', type: 'date' })
  dueDate: Date;

  // Pricing breakdown
  @Column({ name: 'base_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  baseAmount: number;

  @Column({ name: 'usage_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  usageAmount: number;

  @Column({ name: 'tax_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  taxAmount: number;

  @Column({ name: 'discount_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  discountAmount: number;

  @Column({ name: 'total_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  totalAmount: number;

  @Column({ name: 'paid_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  paidAmount: number;

  @Column({
    type: 'enum',
    enum: PlatformInvoiceStatus,
    default: PlatformInvoiceStatus.DRAFT,
  })
  @Index()
  status: PlatformInvoiceStatus;

  // Tenant information snapshot
  @Column({ name: 'tenant_name' })
  tenantName: string;

  @Column({ name: 'tenant_email' })
  tenantEmail: string;

  @Column({ name: 'billing_address', type: 'jsonb', nullable: true })
  billingAddress: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };

  // Payment information
  @Column({ name: 'payment_method', nullable: true })
  paymentMethod: string;

  @Column({ name: 'payment_reference', nullable: true })
  paymentReference: string;

  @Column({ name: 'paid_at', type: 'timestamp', nullable: true })
  paidAt: Date;

  @Column({ type: 'text', nullable: true })
  notes: string;

  // Usage metrics for the billing period
  @Column({ name: 'usage_metrics', type: 'jsonb', nullable: true })
  usageMetrics: {
    activeUsers: number;
    totalBookings: number;
    totalRevenue: number;
    storageUsedGB: number;
    apiCallsCount: number;
    additionalServices: Record<string, any>;
  };

  @OneToMany(() => PlatformInvoiceItem, (item) => item.invoice, { cascade: true })
  items: PlatformInvoiceItem[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Virtual properties
  get balance(): number {
    return Number(this.totalAmount) - Number(this.paidAmount);
  }

  get isPaid(): boolean {
    return this.status === PlatformInvoiceStatus.PAID;
  }

  get isOverdue(): boolean {
    return this.status === PlatformInvoiceStatus.OVERDUE || 
           (this.status === PlatformInvoiceStatus.ISSUED && new Date() > this.dueDate);
  }

  get nextBillingDate(): Date {
    const next = new Date(this.billingPeriodEnd);
    next.setDate(next.getDate() + 1);
    return next;
  }
}