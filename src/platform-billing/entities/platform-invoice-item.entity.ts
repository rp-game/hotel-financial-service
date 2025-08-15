import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, CreateDateColumn, Index } from 'typeorm';
import { PlatformInvoice } from './platform-invoice.entity';

export enum InvoiceItemType {
  SUBSCRIPTION_FEE = 'SUBSCRIPTION_FEE',
  USAGE_FEE = 'USAGE_FEE',
  SETUP_FEE = 'SETUP_FEE',
  ADDON_FEE = 'ADDON_FEE',
  DISCOUNT = 'DISCOUNT',
  TAX = 'TAX',
}

@Entity('platform_invoice_items')
@Index(['invoiceId', 'itemType'])
export class PlatformInvoiceItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'invoice_id' })
  @Index()
  invoiceId: string;

  @Column({ name: 'item_type', type: 'enum', enum: InvoiceItemType })
  itemType: InvoiceItemType;

  @Column({ name: 'description' })
  description: string;

  @Column({ name: 'unit_price', type: 'decimal', precision: 12, scale: 2 })
  unitPrice: number;

  @Column({ name: 'quantity', type: 'decimal', precision: 10, scale: 2, default: 1 })
  quantity: number;

  @Column({ name: 'total_amount', type: 'decimal', precision: 12, scale: 2 })
  totalAmount: number;

  // For usage-based billing
  @Column({ name: 'usage_period_start', type: 'date', nullable: true })
  usagePeriodStart: Date;

  @Column({ name: 'usage_period_end', type: 'date', nullable: true })
  usagePeriodEnd: Date;

  @Column({ name: 'usage_details', type: 'jsonb', nullable: true })
  usageDetails: {
    metricName: string;
    unit: string;
    includedQuantity: number;
    overageRate: number;
    totalUsage: number;
    overageQuantity: number;
  };

  // Tax information
  @Column({ name: 'tax_rate', type: 'decimal', precision: 5, scale: 4, default: 0 })
  taxRate: number;

  @Column({ name: 'tax_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  taxAmount: number;

  @Column({ name: 'is_taxable', default: true })
  isTaxable: boolean;

  @ManyToOne(() => PlatformInvoice, (invoice) => invoice.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invoice_id' })
  invoice: PlatformInvoice;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Virtual properties
  get totalWithTax(): number {
    return Number(this.totalAmount) + Number(this.taxAmount);
  }

  get isOverage(): boolean {
    return this.itemType === InvoiceItemType.USAGE_FEE && 
           this.usageDetails?.overageQuantity > 0;
  }
}