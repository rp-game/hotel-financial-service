import { IsString, IsEnum, IsNumber, IsDate, IsOptional, IsObject, IsArray, IsUUID, Min, IsEmail } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BillingCycle, PlatformInvoiceStatus } from '../entities/platform-invoice.entity';
import { InvoiceItemType } from '../entities/platform-invoice-item.entity';

export class CreatePlatformInvoiceItemDto {
  @ApiProperty({ enum: InvoiceItemType })
  @IsEnum(InvoiceItemType)
  itemType: InvoiceItemType;

  @ApiProperty()
  @IsString()
  description: string;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitPrice: number;

  @ApiProperty({ default: 1 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  quantity: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  totalAmount: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  usagePeriodStart?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  usagePeriodEnd?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  usageDetails?: {
    metricName: string;
    unit: string;
    includedQuantity: number;
    overageRate: number;
    totalUsage: number;
    overageQuantity: number;
  };

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  taxRate?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  taxAmount?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  isTaxable?: boolean;
}

export class CreatePlatformInvoiceDto {
  @ApiProperty()
  @IsUUID()
  tenantId: string;

  @ApiProperty()
  @IsUUID()
  subscriptionId: string;

  @ApiProperty({ enum: BillingCycle })
  @IsEnum(BillingCycle)
  billingCycle: BillingCycle;

  @ApiProperty()
  @IsDate()
  @Type(() => Date)
  billingPeriodStart: Date;

  @ApiProperty()
  @IsDate()
  @Type(() => Date)
  billingPeriodEnd: Date;

  @ApiProperty()
  @IsDate()
  @Type(() => Date)
  issueDate: Date;

  @ApiProperty()
  @IsDate()
  @Type(() => Date)
  dueDate: Date;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  baseAmount: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  usageAmount?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  taxAmount?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  discountAmount?: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  totalAmount: number;

  @ApiProperty()
  @IsString()
  tenantName: string;

  @ApiProperty()
  @IsEmail()
  tenantEmail: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  billingAddress?: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  usageMetrics?: {
    activeUsers: number;
    totalBookings: number;
    totalRevenue: number;
    storageUsedGB: number;
    apiCallsCount: number;
    additionalServices: Record<string, any>;
  };

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ type: [CreatePlatformInvoiceItemDto] })
  @IsArray()
  @Type(() => CreatePlatformInvoiceItemDto)
  items: CreatePlatformInvoiceItemDto[];
}