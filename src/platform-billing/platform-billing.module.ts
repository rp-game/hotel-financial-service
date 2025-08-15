import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlatformBillingController } from './platform-billing.controller';
import { PlatformBillingService } from './platform-billing.service';
import { PlatformInvoice } from './entities/platform-invoice.entity';
import { PlatformInvoiceItem } from './entities/platform-invoice-item.entity';
import { PlatformPayment } from './entities/platform-payment.entity';
import { BillingCycleEntity } from './entities/billing-cycle.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PlatformInvoice,
      PlatformInvoiceItem,
      PlatformPayment,
      BillingCycleEntity,
    ]),
  ],
  controllers: [PlatformBillingController],
  providers: [PlatformBillingService],
  exports: [PlatformBillingService],
})
export class PlatformBillingModule {}