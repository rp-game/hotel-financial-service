import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BillingModule } from './billing/billing.module';
import { InvoiceModule } from './invoices/invoice.module';
import { TransactionModule } from './transactions/transaction.module';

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
        database: configService.get('DATABASE_NAME', 'financial_db'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: configService.get('NODE_ENV') !== 'production',
        logging: configService.get('NODE_ENV') === 'development',
        namingStrategy: {
          tableName: (className: string, customName?: string) => {
            return customName || className.toLowerCase().replace(/([A-Z])/g, '_$1').slice(1) + 's';
          },
          columnName: (propertyName: string, customName?: string) => {
            return customName || propertyName.replace(/([A-Z])/g, '_$1').toLowerCase();
          },
        },
      }),
      inject: [ConfigService],
    }),
    BillingModule,
    InvoiceModule,
    TransactionModule,
  ],
})
export class AppModule {}