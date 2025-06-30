import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Invoice } from './invoice.entity';

export enum InvoiceItemCategory {
  ROOM = 'ROOM',
  SERVICE = 'SERVICE',
  TAX = 'TAX',
  DISCOUNT = 'DISCOUNT',
  FEE = 'FEE',
}

@Entity('invoice_items')
export class InvoiceItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'invoice_id' })
  invoiceId: string;

  @ManyToOne(() => Invoice, (invoice) => invoice.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invoice_id' })
  invoice: Invoice;

  @Column()
  description: string;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  @Column({ name: 'unit_price', type: 'decimal', precision: 10, scale: 2 })
  unitPrice: number;

  @Column({ name: 'total_price', type: 'decimal', precision: 10, scale: 2 })
  totalPrice: number;

  @Column({
    type: 'enum',
    enum: InvoiceItemCategory,
    default: InvoiceItemCategory.SERVICE,
  })
  category: InvoiceItemCategory;

  @Column({ name: 'service_date', type: 'timestamp', nullable: true })
  serviceDate: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}