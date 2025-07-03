import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Invoice, InvoiceStatus } from './entities/invoice.entity';
import { InvoiceItem } from './entities/invoice-item.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';

@Injectable()
export class InvoiceService {
  constructor(
    @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,
    @InjectRepository(InvoiceItem)
    private readonly invoiceItemRepository: Repository<InvoiceItem>,
  ) {}

  async create(createInvoiceDto: CreateInvoiceDto): Promise<Invoice> {
    const { items, ...invoiceData } = createInvoiceDto;

    // Generate invoice number
    const invoiceNumber = await this.generateInvoiceNumber(invoiceData.tenantId, invoiceData.hotelId);

    // Create invoice
    const invoice = this.invoiceRepository.create({
      ...invoiceData,
      invoiceNumber,
      issueDate: new Date(invoiceData.issueDate),
      dueDate: new Date(invoiceData.dueDate),
    });

    const savedInvoice = await this.invoiceRepository.save(invoice);

    // Create invoice items
    if (items && items.length > 0) {
      const invoiceItems = items.map(item => 
        this.invoiceItemRepository.create({
          ...item,
          invoiceId: savedInvoice.id,
          serviceDate: item.serviceDate ? new Date(item.serviceDate) : null,
        })
      );

      await this.invoiceItemRepository.save(invoiceItems);
    }

    // Return invoice with items
    return this.findOne(savedInvoice.id, invoiceData.tenantId, invoiceData.hotelId);
  }

  async findAll(
    tenantId: string,
    hotelId: string,
    options: {
      status?: InvoiceStatus;
      guestName?: string;
      dateFrom?: string;
      dateTo?: string;
      page?: number | string;
      limit?: number | string;
    } = {}
  ): Promise<{ data: Invoice[]; total: number; page: number; limit: number }> {
    const { 
      status, 
      guestName, 
      dateFrom, 
      dateTo, 
      page: pageParam = 1, 
      limit: limitParam = 20 
    } = options;
    
    // Convert string parameters to numbers with fallbacks
    const page = typeof pageParam === 'string' ? parseInt(pageParam, 10) || 1 : pageParam || 1;
    const limit = typeof limitParam === 'string' ? parseInt(limitParam, 10) || 20 : limitParam || 20;

    const queryBuilder = this.invoiceRepository
      .createQueryBuilder('invoice')
      .leftJoinAndSelect('invoice.items', 'items')
      .where('invoice.tenantId = :tenantId', { tenantId })
      .andWhere('invoice.hotelId = :hotelId', { hotelId });

    if (status) {
      queryBuilder.andWhere('invoice.status = :status', { status });
    }

    if (guestName) {
      queryBuilder.andWhere('invoice.guestName ILIKE :guestName', { 
        guestName: `%${guestName}%` 
      });
    }

    if (dateFrom && dateTo) {
      queryBuilder.andWhere('invoice.issueDate BETWEEN :dateFrom AND :dateTo', {
        dateFrom: new Date(dateFrom),
        dateTo: new Date(dateTo),
      });
    }

    queryBuilder
      .orderBy('invoice.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findOne(id: string, tenantId: string, hotelId: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id, tenantId, hotelId },
      relations: ['items'],
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID ${id} not found`);
    }

    return invoice;
  }

  async update(
    id: string,
    updateInvoiceDto: UpdateInvoiceDto,
    tenantId: string,
    hotelId: string
  ): Promise<Invoice> {
    const invoice = await this.findOne(id, tenantId, hotelId);

    // Check if invoice can be updated
    if (invoice.status === InvoiceStatus.PAID && updateInvoiceDto.status !== InvoiceStatus.PAID) {
      throw new BadRequestException('Cannot modify a paid invoice');
    }

    const { items, ...updateData } = updateInvoiceDto;

    // Update invoice
    Object.assign(invoice, {
      ...updateData,
      issueDate: updateData.issueDate ? new Date(updateData.issueDate) : invoice.issueDate,
      dueDate: updateData.dueDate ? new Date(updateData.dueDate) : invoice.dueDate,
    });

    await this.invoiceRepository.save(invoice);

    // Update items if provided
    if (items) {
      // Remove existing items
      await this.invoiceItemRepository.delete({ invoiceId: id });

      // Add new items
      if (items.length > 0) {
        const invoiceItems = items.map(item => 
          this.invoiceItemRepository.create({
            ...item,
            invoiceId: id,
            serviceDate: item.serviceDate ? new Date(item.serviceDate) : null,
          })
        );

        await this.invoiceItemRepository.save(invoiceItems);
      }
    }

    return this.findOne(id, tenantId, hotelId);
  }

  async remove(id: string, tenantId: string, hotelId: string): Promise<void> {
    const invoice = await this.findOne(id, tenantId, hotelId);

    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException('Cannot delete a paid invoice');
    }

    await this.invoiceRepository.remove(invoice);
  }

  async markAsPaid(id: string, paidAmount: number, tenantId: string, hotelId: string): Promise<Invoice> {
    const invoice = await this.findOne(id, tenantId, hotelId);

    invoice.paidAmount = paidAmount;
    invoice.status = paidAmount >= invoice.totalAmount ? InvoiceStatus.PAID : InvoiceStatus.ISSUED;

    await this.invoiceRepository.save(invoice);

    return invoice;
  }

  async getFinancialStats(
    tenantId: string,
    hotelId: string,
    dateFrom?: string,
    dateTo?: string
  ): Promise<{
    totalRevenue: number;
    totalOutstanding: number;
    totalPaid: number;
    invoiceCount: number;
    overdueCount: number;
  }> {
    const queryBuilder = this.invoiceRepository
      .createQueryBuilder('invoice')
      .where('invoice.tenantId = :tenantId', { tenantId })
      .andWhere('invoice.hotelId = :hotelId', { hotelId });

    if (dateFrom && dateTo) {
      queryBuilder.andWhere('invoice.issueDate BETWEEN :dateFrom AND :dateTo', {
        dateFrom: new Date(dateFrom),
        dateTo: new Date(dateTo),
      });
    }

    const invoices = await queryBuilder.getMany();

    const stats = invoices.reduce(
      (acc, invoice) => {
        acc.totalRevenue += Number(invoice.totalAmount);
        acc.totalPaid += Number(invoice.paidAmount);
        acc.totalOutstanding += Number(invoice.totalAmount) - Number(invoice.paidAmount);
        acc.invoiceCount += 1;

        if (invoice.status === InvoiceStatus.OVERDUE) {
          acc.overdueCount += 1;
        }

        return acc;
      },
      {
        totalRevenue: 0,
        totalOutstanding: 0,
        totalPaid: 0,
        invoiceCount: 0,
        overdueCount: 0,
      }
    );

    return stats;
  }

  private async generateInvoiceNumber(tenantId: string, hotelId: string): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');

    // Count invoices for this month
    const startOfMonth = new Date(year, today.getMonth(), 1);
    const endOfMonth = new Date(year, today.getMonth() + 1, 0);

    const count = await this.invoiceRepository.count({
      where: {
        tenantId,
        hotelId,
        createdAt: Between(startOfMonth, endOfMonth),
      },
    });

    const sequence = String(count + 1).padStart(4, '0');
    return `INV-${year}${month}-${sequence}`;
  }
}