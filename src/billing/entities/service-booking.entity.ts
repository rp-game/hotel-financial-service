import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { AdditionalService } from './additional-service.entity';

export enum ServiceBookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

@Entity('service_bookings')
export class ServiceBooking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tenantId: string;

  @Column()
  hotelId: string;

  @Column()
  serviceId: string;

  @ManyToOne(() => AdditionalService)
  @JoinColumn()
  service: AdditionalService;

  @Column()
  customerName: string;

  @Column()
  customerEmail: string;

  @Column({ nullable: true })
  customerPhone: string;

  @Column({ nullable: true })
  bookingId: string | null;

  @Column({ nullable: true })
  roomNumber: string | null;

  @Column({ type: 'date' })
  serviceDate: string;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  @Column({ 
    type: 'decimal', 
    precision: 10, 
    scale: 2 
  })
  unitPrice: number;

  @Column({ 
    type: 'decimal', 
    precision: 10, 
    scale: 2 
  })
  totalAmount: number;

  @Column()
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}