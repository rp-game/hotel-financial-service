import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { PlatformBillingService } from './platform-billing.service';
import { CreatePlatformInvoiceDto } from './dto/create-platform-invoice.dto';
import { CreatePlatformPaymentDto } from './dto/create-platform-payment.dto';
import { PlatformInvoiceQueryDto, PlatformPaymentQueryDto, RevenueStatsQueryDto } from './dto/platform-billing-query.dto';
import { PlatformInvoice, PlatformInvoiceStatus } from './entities/platform-invoice.entity';
import { PlatformPayment } from './entities/platform-payment.entity';

@ApiTags('Platform Billing')
@ApiBearerAuth()
@Controller('platform/billing')
export class PlatformBillingController {
  constructor(private readonly billingService: PlatformBillingService) {}

  // Invoice Management
  @Post('invoices')
  @ApiOperation({ summary: 'Create a platform invoice' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Invoice created successfully', type: PlatformInvoice })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid invoice data' })
  async createInvoice(@Body() createInvoiceDto: CreatePlatformInvoiceDto): Promise<PlatformInvoice> {
    return this.billingService.createInvoice(createInvoiceDto);
  }

  @Get('invoices')
  @ApiOperation({ summary: 'Get platform invoices with filtering and pagination' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Invoices retrieved successfully' })
  async getInvoices(@Query() query: PlatformInvoiceQueryDto) {
    return this.billingService.findInvoices(query);
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get a platform invoice by ID' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Invoice retrieved successfully', type: PlatformInvoice })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Invoice not found' })
  async getInvoice(@Param('id', ParseUUIDPipe) id: string): Promise<PlatformInvoice> {
    return this.billingService.findInvoiceById(id);
  }

  @Patch('invoices/:id/issue')
  @ApiOperation({ summary: 'Issue a draft invoice' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Invoice issued successfully', type: PlatformInvoice })
  async issueInvoice(@Param('id', ParseUUIDPipe) id: string): Promise<PlatformInvoice> {
    return this.billingService.issueInvoice(id);
  }

  @Patch('invoices/:id/cancel')
  @ApiOperation({ summary: 'Cancel an invoice' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Invoice cancelled successfully', type: PlatformInvoice })
  async cancelInvoice(@Param('id', ParseUUIDPipe) id: string): Promise<PlatformInvoice> {
    return this.billingService.cancelInvoice(id);
  }

  @Patch('invoices/:id/status')
  @ApiOperation({ summary: 'Update invoice status' })
  @ApiParam({ name: 'id', description: 'Invoice ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Invoice status updated successfully', type: PlatformInvoice })
  async updateInvoiceStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: PlatformInvoiceStatus,
  ): Promise<PlatformInvoice> {
    return this.billingService.updateInvoiceStatus(id, status);
  }

  // Payment Management
  @Post('payments')
  @ApiOperation({ summary: 'Record a platform payment' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Payment recorded successfully', type: PlatformPayment })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payment data' })
  async createPayment(@Body() createPaymentDto: CreatePlatformPaymentDto): Promise<PlatformPayment> {
    return this.billingService.createPayment(createPaymentDto);
  }

  @Get('payments')
  @ApiOperation({ summary: 'Get platform payments with filtering and pagination' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payments retrieved successfully' })
  async getPayments(@Query() query: PlatformPaymentQueryDto) {
    return this.billingService.findPayments(query);
  }

  // Revenue Analytics
  @Get('revenue-stats')
  @ApiOperation({ summary: 'Get platform revenue statistics' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Revenue stats retrieved successfully' })
  async getRevenueStats(@Query() query: RevenueStatsQueryDto) {
    return this.billingService.getRevenueStats(query);
  }

  // Dashboard endpoints for quick stats
  @Get('dashboard/overview')
  @ApiOperation({ summary: 'Get billing dashboard overview' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard overview retrieved successfully' })
  async getDashboardOverview(@Query('tenantId') tenantId?: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Get current month stats
    const currentMonthStats = await this.billingService.getRevenueStats({
      tenantId,
      startDate: startOfMonth,
      endDate: endOfMonth,
      groupBy: 'MONTHLY',
    });

    // Get recent invoices
    const recentInvoices = await this.billingService.findInvoices({
      tenantId,
      page: 1,
      limit: 5,
      sortBy: 'createdAt',
      sortOrder: 'DESC',
    });

    // Get overdue invoices
    const overdueInvoices = await this.billingService.findInvoices({
      tenantId,
      status: PlatformInvoiceStatus.OVERDUE,
      page: 1,
      limit: 10,
    });

    return {
      currentMonth: currentMonthStats,
      recentInvoices: recentInvoices.invoices,
      overdueInvoices: overdueInvoices.invoices,
      summary: {
        totalInvoices: recentInvoices.total,
        overdueCount: overdueInvoices.total,
        monthlyRevenue: currentMonthStats.overall?.total_revenue || 0,
        monthlyTransactions: currentMonthStats.overall?.total_transactions || 0,
      },
    };
  }

  @Get('dashboard/tenant/:tenantId')
  @ApiOperation({ summary: 'Get billing information for a specific tenant' })
  @ApiParam({ name: 'tenantId', description: 'Tenant ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant billing info retrieved successfully' })
  async getTenantBilling(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    const [invoices, payments, revenueStats] = await Promise.all([
      this.billingService.findInvoices({
        tenantId,
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'DESC',
      }),
      this.billingService.findPayments({
        tenantId,
        page: 1,
        limit: 10,
        sortBy: 'paymentDate',
        sortOrder: 'DESC',
      }),
      this.billingService.getRevenueStats({
        tenantId,
        groupBy: 'MONTHLY',
      }),
    ]);

    return {
      tenant: { tenantId },
      invoices: invoices.invoices,
      payments: payments.payments,
      revenueStats,
      summary: {
        totalInvoices: invoices.total,
        totalPayments: payments.total,
        totalRevenue: revenueStats.overall?.total_revenue || 0,
        lastPaymentDate: payments.payments[0]?.paymentDate || null,
      },
    };
  }
}