import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum ServiceType {
  ONE_TIME = 'ONE_TIME',
  RECURRING = 'RECURRING',
  ON_DEMAND = 'ON_DEMAND'
}

export enum PricingType {
  FIXED = 'FIXED',
  HOURLY = 'HOURLY',
  DAILY = 'DAILY',  
  PACKAGE = 'PACKAGE'
}

export enum ServiceCategory {
  ROOM_SERVICE = 'ROOM_SERVICE',
  SPA_WELLNESS = 'SPA_WELLNESS',
  TRANSPORTATION = 'TRANSPORTATION',
  FOOD_BEVERAGE = 'FOOD_BEVERAGE',
  LAUNDRY_CLEANING = 'LAUNDRY_CLEANING',
  BUSINESS_SERVICES = 'BUSINESS_SERVICES',
  ENTERTAINMENT = 'ENTERTAINMENT',
  CONCIERGE = 'CONCIERGE',
  PET_SERVICES = 'PET_SERVICES',
  OTHER = 'OTHER'
}

@Entity('additional_services')
export class AdditionalService {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tenantId: string;

  @Column()
  hotelId: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column()
  serviceType: string;

  @Column()
  category: string;

  @Column({ 
    type: 'decimal', 
    precision: 10, 
    scale: 2 
  })
  basePrice: number;

  @Column({ 
    type: 'decimal', 
    precision: 5, 
    scale: 4, 
    default: 0.1 
  })
  taxRate: number;

  @Column({ 
    type: 'decimal', 
    precision: 10, 
    scale: 2,
    transformer: {
      to: (value) => value,
      from: (value) => value ? parseFloat(value) : 0
    }
  })
  finalPrice: number;

  @Column()
  pricingType: string;

  @Column({ default: false })
  requiresBooking: boolean;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: true })
  isAvailable: boolean;

  @Column({ type: 'int', nullable: true })
  maxQuantity: number | null;

  @Column({ type: 'date', nullable: true })
  availableFrom: string | null;

  @Column({ type: 'date', nullable: true })
  availableTo: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}