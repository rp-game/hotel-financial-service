import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BillingModule } from './billing/billing.module';
import { InvoiceModule } from './invoices/invoice.module';
import { TransactionModule } from './transactions/transaction.module';
import { PlatformBillingModule } from './platform-billing/platform-billing.module';
import { FinancialNatsController } from './financial-nats.controller';
import { SnakeCaseNamingStrategy } from './common/snake-case-naming.strategy';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DATABASE_HOST', 'localhost'),
        port: configService.get('DATABASE_PORT', 5432),
        username: configService.get('DATABASE_USER', 'postgres'),
        password: configService.get('DATABASE_PASSWORD', 'password'),
        database: configService.get('DATABASE_NAME', 'sz_financial'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: false, // Disable auto-sync to prevent conflicts
        logging: configService.get('NODE_ENV') === 'development',
        autoLoadEntities: true,
        cache: false, // Disable query cache
        maxQueryExecutionTime: 10000,
        namingStrategy: new SnakeCaseNamingStrategy(),
      }),
      inject: [ConfigService],
    }),
    BillingModule,
    InvoiceModule,
    TransactionModule,
    PlatformBillingModule,
  ],
  controllers: [FinancialNatsController],
})
export class AppModule {}