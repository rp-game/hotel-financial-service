import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BillingService } from './billing.service';
import { BillingController } from './billing.controller';
import { AdditionalService } from './entities/additional-service.entity';
import { ServiceBooking } from './entities/service-booking.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AdditionalService, ServiceBooking])],
  controllers: [BillingController],
  providers: [BillingService],
  exports: [BillingService],
})
export class BillingModule {}