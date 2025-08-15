import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThanOrEqual, MoreThanOrEqual, Like } from 'typeorm';
import { PlatformInvoice, PlatformInvoiceStatus } from './entities/platform-invoice.entity';
import { PlatformInvoiceItem } from './entities/platform-invoice-item.entity';
import { PlatformPayment, PaymentStatus } from './entities/platform-payment.entity';
import { BillingCycleEntity, BillingCycleStatus } from './entities/billing-cycle.entity';
import { CreatePlatformInvoiceDto } from './dto/create-platform-invoice.dto';
import { CreatePlatformPaymentDto } from './dto/create-platform-payment.dto';
import { PlatformInvoiceQueryDto, PlatformPaymentQueryDto, RevenueStatsQueryDto } from './dto/platform-billing-query.dto';

@Injectable()
export class PlatformBillingService {
  private readonly logger = new Logger(PlatformBillingService.name);

  constructor(
    @InjectRepository(PlatformInvoice)
    private readonly invoiceRepository: Repository<PlatformInvoice>,
    @InjectRepository(PlatformInvoiceItem)
    private readonly invoiceItemRepository: Repository<PlatformInvoiceItem>,
    @InjectRepository(PlatformPayment)
    private readonly paymentRepository: Repository<PlatformPayment>,
    @InjectRepository(BillingCycleEntity)
    private readonly billingCycleRepository: Repository<BillingCycleEntity>,
  ) {}

  // Invoice Management
  async createInvoice(createInvoiceDto: CreatePlatformInvoiceDto): Promise<PlatformInvoice> {
    this.logger.log(`Creating platform invoice for tenant: ${createInvoiceDto.tenantId}`);

    const invoiceNumber = await this.generateInvoiceNumber();
    
    const invoice = this.invoiceRepository.create({
      ...createInvoiceDto,
      invoiceNumber,
      status: PlatformInvoiceStatus.DRAFT,
    });

    const savedInvoice = await this.invoiceRepository.save(invoice);

    // Create invoice items
    for (const itemDto of createInvoiceDto.items) {
      const item = this.invoiceItemRepository.create({
        ...itemDto,
        invoiceId: savedInvoice.id,
      });
      await this.invoiceItemRepository.save(item);
    }

    return this.findInvoiceById(savedInvoice.id);
  }

  async findInvoices(query: PlatformInvoiceQueryDto): Promise<{ invoices: PlatformInvoice[]; total: number; page: number; limit: number }> {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'DESC', ...filters } = query;
    
    const queryBuilder = this.invoiceRepository
      .createQueryBuilder('invoice')
      .leftJoinAndSelect('invoice.items', 'items');

    // Apply filters
    if (filters.tenantId) {
      queryBuilder.andWhere('invoice.tenantId = :tenantId', { tenantId: filters.tenantId });
    }

    if (filters.status) {
      queryBuilder.andWhere('invoice.status = :status', { status: filters.status });
    }

    if (filters.billingCycle) {
      queryBuilder.andWhere('invoice.billingCycle = :billingCycle', { billingCycle: filters.billingCycle });
    }

    if (filters.issueStartDate && filters.issueEndDate) {
      queryBuilder.andWhere('invoice.issueDate BETWEEN :issueStartDate AND :issueEndDate', {
        issueStartDate: filters.issueStartDate,
        issueEndDate: filters.issueEndDate,
      });
    }

    if (filters.dueStartDate && filters.dueEndDate) {
      queryBuilder.andWhere('invoice.dueDate BETWEEN :dueStartDate AND :dueEndDate', {
        dueStartDate: filters.dueStartDate,
        dueEndDate: filters.dueEndDate,
      });
    }

    if (filters.minAmount !== undefined) {
      queryBuilder.andWhere('invoice.totalAmount >= :minAmount', { minAmount: filters.minAmount });
    }

    if (filters.maxAmount !== undefined) {
      queryBuilder.andWhere('invoice.totalAmount <= :maxAmount', { maxAmount: filters.maxAmount });
    }

    if (filters.tenantName) {
      queryBuilder.andWhere('invoice.tenantName ILIKE :tenantName', { 
        tenantName: `%${filters.tenantName}%` 
      });
    }

    // Apply sorting
    queryBuilder.orderBy(`invoice.${sortBy}`, sortOrder);

    // Apply pagination
    const total = await queryBuilder.getCount();
    const invoices = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { invoices, total, page, limit };
  }

  async findInvoiceById(id: string): Promise<PlatformInvoice> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id },
      relations: ['items'],
    });

    if (!invoice) {
      throw new NotFoundException(`Platform invoice with ID ${id} not found`);
    }

    return invoice;
  }

  async updateInvoiceStatus(id: string, status: PlatformInvoiceStatus): Promise<PlatformInvoice> {
    const invoice = await this.findInvoiceById(id);
    
    invoice.status = status;
    if (status === PlatformInvoiceStatus.PAID) {
      invoice.paidAmount = invoice.totalAmount;
      invoice.paidAt = new Date();
    }

    return this.invoiceRepository.save(invoice);
  }

  // Payment Management
  async createPayment(createPaymentDto: CreatePlatformPaymentDto): Promise<PlatformPayment> {
    this.logger.log(`Creating platform payment for invoice: ${createPaymentDto.invoiceId}`);

    // Verify invoice exists and is payable
    const invoice = await this.findInvoiceById(createPaymentDto.invoiceId);
    if (invoice.status === PlatformInvoiceStatus.PAID) {
      throw new BadRequestException('Invoice is already fully paid');
    }

    const paymentReference = await this.generatePaymentReference();
    
    const payment = this.paymentRepository.create({
      ...createPaymentDto,
      paymentReference,
    });

    const savedPayment = await this.paymentRepository.save(payment);

    // Update invoice if payment is successful
    if (createPaymentDto.status === PaymentStatus.COMPLETED) {
      invoice.paidAmount = Number(invoice.paidAmount) + Number(createPaymentDto.amount);
      if (invoice.paidAmount >= invoice.totalAmount) {
        invoice.status = PlatformInvoiceStatus.PAID;
        invoice.paidAt = createPaymentDto.paymentDate;
      }
      await this.invoiceRepository.save(invoice);
    }

    return savedPayment;
  }

  async findPayments(query: PlatformPaymentQueryDto): Promise<{ payments: PlatformPayment[]; total: number; page: number; limit: number }> {
    const { page = 1, limit = 20, sortBy = 'paymentDate', sortOrder = 'DESC', ...filters } = query;
    
    const queryBuilder = this.paymentRepository.createQueryBuilder('payment');

    // Apply filters
    if (filters.tenantId) {
      queryBuilder.andWhere('payment.tenantId = :tenantId', { tenantId: filters.tenantId });
    }

    if (filters.invoiceId) {
      queryBuilder.andWhere('payment.invoiceId = :invoiceId', { invoiceId: filters.invoiceId });
    }

    if (filters.status) {
      queryBuilder.andWhere('payment.status = :status', { status: filters.status });
    }

    if (filters.paymentMethod) {
      queryBuilder.andWhere('payment.paymentMethod = :paymentMethod', { paymentMethod: filters.paymentMethod });
    }

    if (filters.paymentStartDate && filters.paymentEndDate) {
      queryBuilder.andWhere('payment.paymentDate BETWEEN :paymentStartDate AND :paymentEndDate', {
        paymentStartDate: filters.paymentStartDate,
        paymentEndDate: filters.paymentEndDate,
      });
    }

    if (filters.minAmount !== undefined) {
      queryBuilder.andWhere('payment.amount >= :minAmount', { minAmount: filters.minAmount });
    }

    if (filters.maxAmount !== undefined) {
      queryBuilder.andWhere('payment.amount <= :maxAmount', { maxAmount: filters.maxAmount });
    }

    if (filters.gateway) {
      queryBuilder.andWhere('payment.gateway = :gateway', { gateway: filters.gateway });
    }

    // Apply sorting
    queryBuilder.orderBy(`payment.${sortBy}`, sortOrder);

    // Apply pagination
    const total = await queryBuilder.getCount();
    const payments = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return { payments, total, page, limit };
  }

  // Revenue Analytics
  async getRevenueStats(query: RevenueStatsQueryDto): Promise<any> {
    const { startDate, endDate, groupBy = 'MONTHLY', tenantId, currency = 'USD' } = query;

    let dateCondition = '';
    const params: any = {};

    if (startDate && endDate) {
      dateCondition = 'AND payment.paymentDate BETWEEN :startDate AND :endDate';
      params.startDate = startDate;
      params.endDate = endDate;
    }

    if (tenantId) {
      dateCondition += ' AND payment.tenantId = :tenantId';
      params.tenantId = tenantId;
    }

    if (currency) {
      dateCondition += ' AND payment.currency = :currency';
      params.currency = currency;
    }

    let dateFormat = '';
    switch (groupBy) {
      case 'DAILY':
        dateFormat = 'DATE(payment.paymentDate)';
        break;
      case 'WEEKLY':
        dateFormat = 'DATE_TRUNC(\'week\', payment.paymentDate)';
        break;
      case 'MONTHLY':
        dateFormat = 'DATE_TRUNC(\'month\', payment.paymentDate)';
        break;
      case 'QUARTERLY':
        dateFormat = 'DATE_TRUNC(\'quarter\', payment.paymentDate)';
        break;
      case 'YEARLY':
        dateFormat = 'DATE_TRUNC(\'year\', payment.paymentDate)';
        break;
    }

    const revenueQuery = `
      SELECT 
        ${dateFormat} as period,
        COUNT(*) as transaction_count,
        SUM(payment.amount) as total_revenue,
        AVG(payment.amount) as average_transaction,
        SUM(payment.processing_fee) as total_fees,
        SUM(payment.net_amount) as net_revenue
      FROM platform_payments payment
      WHERE payment.status = 'COMPLETED' ${dateCondition}
      GROUP BY ${dateFormat}
      ORDER BY period ASC
    `;

    const revenueData = await this.paymentRepository.query(revenueQuery, Object.values(params));

    // Get overall stats
    const overallQuery = `
      SELECT 
        COUNT(*) as total_transactions,
        SUM(payment.amount) as total_revenue,
        AVG(payment.amount) as average_transaction,
        SUM(payment.processing_fee) as total_fees,
        SUM(payment.net_amount) as net_revenue,
        COUNT(DISTINCT payment.tenantId) as unique_tenants
      FROM platform_payments payment
      WHERE payment.status = 'COMPLETED' ${dateCondition}
    `;

    const [overallStats] = await this.paymentRepository.query(overallQuery, Object.values(params));

    return {
      period: { startDate, endDate, groupBy },
      overall: overallStats,
      breakdown: revenueData,
    };
  }

  // Utility methods
  private async generateInvoiceNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    
    const lastInvoice = await this.invoiceRepository
      .createQueryBuilder('invoice')
      .where('invoice.invoiceNumber LIKE :pattern', { pattern: `PLT-${year}${month}%` })
      .orderBy('invoice.invoiceNumber', 'DESC')
      .getOne();

    let sequence = 1;
    if (lastInvoice) {
      const lastSequence = parseInt(lastInvoice.invoiceNumber.slice(-4));
      sequence = lastSequence + 1;
    }

    return `PLT-${year}${month}-${String(sequence).padStart(4, '0')}`;
  }

  private async generatePaymentReference(): Promise<string> {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `PAY-${timestamp}-${random}`;
  }

  // Invoice lifecycle methods
  async issueInvoice(id: string): Promise<PlatformInvoice> {
    return this.updateInvoiceStatus(id, PlatformInvoiceStatus.ISSUED);
  }

  async markInvoiceOverdue(id: string): Promise<PlatformInvoice> {
    return this.updateInvoiceStatus(id, PlatformInvoiceStatus.OVERDUE);
  }

  async cancelInvoice(id: string): Promise<PlatformInvoice> {
    return this.updateInvoiceStatus(id, PlatformInvoiceStatus.CANCELLED);
  }
}