import { IsString, IsOptional, IsNumber, Min, Max, IsBoolean, IsEnum, IsInt, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ServiceType, ServiceCategory, PricingType } from '../entities/additional-service.entity';

export class CreateAdditionalServiceDto {
  @ApiPropertyOptional({ description: 'Tenant ID (defaults to user context)' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID (defaults to user context)' })
  @IsOptional()
  @IsString()
  hotelId?: string;

  @ApiProperty({ description: 'Service name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Service description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ 
    description: 'Service type', 
    enum: ServiceType,
    default: ServiceType.ONE_TIME
  })
  @IsOptional()
  @IsEnum(ServiceType)
  serviceType?: ServiceType;

  @ApiPropertyOptional({ 
    description: 'Service category', 
    enum: ServiceCategory,
    default: ServiceCategory.OTHER
  })
  @IsOptional()
  @IsEnum(ServiceCategory)
  category?: ServiceCategory;

  @ApiProperty({ description: 'Base price' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  basePrice: number;

  @ApiPropertyOptional({ description: 'Tax rate (0.0 to 1.0)', default: 0.1 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(1)
  taxRate?: number;

  @ApiPropertyOptional({ description: 'Final price after tax' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  finalPrice?: number;

  @ApiPropertyOptional({ 
    description: 'Pricing type', 
    enum: PricingType,
    default: PricingType.FIXED
  })
  @IsOptional()
  @IsEnum(PricingType)
  pricingType?: PricingType;

  @ApiPropertyOptional({ description: 'Requires booking', default: false })
  @IsOptional()
  @IsBoolean()
  requiresBooking?: boolean;

  @ApiPropertyOptional({ description: 'Is service active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Is service available', default: true })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiPropertyOptional({ description: 'Maximum quantity available' })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxQuantity?: number;

  @ApiPropertyOptional({ description: 'Available from date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  availableFrom?: string;

  @ApiPropertyOptional({ description: 'Available to date (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  availableTo?: string;
}