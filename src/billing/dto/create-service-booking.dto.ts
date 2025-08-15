import { IsString, IsOptional, IsNumber, Min, IsInt, IsEmail, IsDateString, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ServiceBookingStatus } from '../entities/service-booking.entity';

export class CreateServiceBookingDto {
  @ApiPropertyOptional({ description: 'Tenant ID (defaults to user context)' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Hotel ID (defaults to user context)' })
  @IsOptional()
  @IsString()
  hotelId?: string;

  @ApiProperty({ description: 'Service ID' })
  @IsString()
  serviceId: string;

  @ApiProperty({ description: 'Customer name' })
  @IsString()
  customerName: string;

  @ApiProperty({ description: 'Customer email' })
  @IsEmail()
  customerEmail: string;

  @ApiPropertyOptional({ description: 'Customer phone' })
  @IsOptional()  
  @IsString()
  customerPhone?: string;

  @ApiPropertyOptional({ description: 'Associated booking ID' })
  @IsOptional()
  @IsString()
  bookingId?: string;

  @ApiPropertyOptional({ description: 'Room number' })
  @IsOptional()
  @IsString()
  roomNumber?: string;

  @ApiProperty({ description: 'Service date (YYYY-MM-DD)' })
  @IsDateString()
  serviceDate: string;

  @ApiPropertyOptional({ description: 'Quantity', default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional({ 
    description: 'Booking status', 
    enum: ServiceBookingStatus,
    default: ServiceBookingStatus.PENDING
  })
  @IsOptional()
  @IsEnum(ServiceBookingStatus)
  status?: ServiceBookingStatus;

  @ApiPropertyOptional({ description: 'Additional notes' })
  @IsOptional()
  @IsString()
  notes?: string;
}