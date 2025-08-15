import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdditionalService, ServiceCategory } from './entities/additional-service.entity';
import { ServiceBooking, ServiceBookingStatus } from './entities/service-booking.entity';
import { CreateAdditionalServiceDto } from './dto/create-additional-service.dto';
import { UpdateAdditionalServiceDto } from './dto/update-additional-service.dto';
import { CreateServiceBookingDto } from './dto/create-service-booking.dto';

@Injectable()
export class BillingService {
  constructor(
    @InjectRepository(AdditionalService)
    private readonly additionalServiceRepository: Repository<AdditionalService>,
    @InjectRepository(ServiceBooking)
    private readonly serviceBookingRepository: Repository<ServiceBooking>,
  ) {}

  async createAdditionalService(createServiceDto: CreateAdditionalServiceDto): Promise<AdditionalService> {
    // Calculate finalPrice if not provided
    const finalPrice = createServiceDto.finalPrice || (createServiceDto.basePrice * (1 + (createServiceDto.taxRate || 0.1)));
    
    const serviceData = {
      ...createServiceDto,
      finalPrice
    };
    
    const service = this.additionalServiceRepository.create(serviceData);
    return this.additionalServiceRepository.save(service);
  }

  async findAllAdditionalServices(
    tenantId: string,
    hotelId: string,
    options: {
      category?: string;
      isActive?: boolean;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<{ data: AdditionalService[]; total: number; page: number; limit: number }> {
    const { category, isActive, page = 1, limit = 50 } = options;

    const queryBuilder = this.additionalServiceRepository
      .createQueryBuilder('service')
      .where('service.tenantId = :tenantId', { tenantId })
      .andWhere('service.hotelId = :hotelId', { hotelId });

    if (category) {
      queryBuilder.andWhere('service.category = :category', { category });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('service.isActive = :isActive', { isActive });
    }

    queryBuilder
      .orderBy('service.category', 'ASC')
      .addOrderBy('service.name', 'ASC')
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

  async findOneAdditionalService(
    id: string,
    tenantId: string,
    hotelId: string
  ): Promise<AdditionalService> {
    const service = await this.additionalServiceRepository.findOne({
      where: { id, tenantId, hotelId },
    });

    if (!service) {
      throw new NotFoundException(`Additional service with ID ${id} not found`);
    }

    return service;
  }

  async updateAdditionalService(
    id: string,
    updateServiceDto: UpdateAdditionalServiceDto,
    tenantId: string,
    hotelId: string
  ): Promise<AdditionalService> {
    const service = await this.findOneAdditionalService(id, tenantId, hotelId);

    Object.assign(service, updateServiceDto);

    return this.additionalServiceRepository.save(service);
  }

  async removeAdditionalService(
    id: string,
    tenantId: string,
    hotelId: string
  ): Promise<void> {
    const service = await this.findOneAdditionalService(id, tenantId, hotelId);
    await this.additionalServiceRepository.remove(service);
  }

  async getServiceCategories(tenantId: string, hotelId: string): Promise<string[]> {
    const result = await this.additionalServiceRepository
      .createQueryBuilder('service')
      .select('DISTINCT service.category', 'category')
      .where('service.tenantId = :tenantId', { tenantId })
      .andWhere('service.hotelId = :hotelId', { hotelId })
      .andWhere('service.isActive = true')
      .orderBy('service.category', 'ASC')
      .getRawMany();

    return result.map(row => row.category);
  }

  // Service Booking Operations
  async createServiceBooking(createBookingDto: CreateServiceBookingDto): Promise<ServiceBooking> {
    // Calculate final price
    const service = await this.additionalServiceRepository.findOne({
      where: { id: createBookingDto.serviceId, tenantId: createBookingDto.tenantId, hotelId: createBookingDto.hotelId }
    });

    if (!service) {
      throw new NotFoundException(`Service with ID ${createBookingDto.serviceId} not found`);
    }

    const unitPrice = service.finalPrice || service.basePrice;
    const quantity = createBookingDto.quantity || 1;
    const totalAmount = unitPrice * quantity;

    const bookingData = {
      ...createBookingDto,
      quantity,
      unitPrice,
      totalAmount,
    };

    const booking = this.serviceBookingRepository.create(bookingData);
    return this.serviceBookingRepository.save(booking);
  }

  async findAllServiceBookings(
    tenantId: string,
    hotelId: string,
    options: {
      serviceId?: string;
      customerId?: string;
      status?: ServiceBookingStatus;
      serviceDateFrom?: string;
      serviceDateTo?: string;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<{ data: ServiceBooking[]; total: number; page: number; limit: number }> {
    const { serviceId, customerId, status, serviceDateFrom, serviceDateTo, page = 1, limit = 50 } = options;

    const queryBuilder = this.serviceBookingRepository
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.service', 'service')
      .where('booking.tenantId = :tenantId', { tenantId })
      .andWhere('booking.hotelId = :hotelId', { hotelId });

    if (serviceId) {
      queryBuilder.andWhere('booking.serviceId = :serviceId', { serviceId });
    }

    if (customerId) {
      queryBuilder.andWhere('booking.customerId = :customerId', { customerId });
    }

    if (status) {
      queryBuilder.andWhere('booking.status = :status', { status });
    }

    if (serviceDateFrom) {
      queryBuilder.andWhere('booking.serviceDate >= :serviceDateFrom', { serviceDateFrom });
    }

    if (serviceDateTo) {
      queryBuilder.andWhere('booking.serviceDate <= :serviceDateTo', { serviceDateTo });
    }

    queryBuilder
      .orderBy('booking.serviceDate', 'DESC')
      .addOrderBy('booking.createdAt', 'DESC')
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

  async findOneServiceBooking(
    id: string,
    tenantId: string,
    hotelId: string
  ): Promise<ServiceBooking> {
    const booking = await this.serviceBookingRepository.findOne({
      where: { id, tenantId, hotelId },
      relations: ['service'],
    });

    if (!booking) {
      throw new NotFoundException(`Service booking with ID ${id} not found`);
    }

    return booking;
  }

  async updateServiceBooking(
    id: string,
    updateData: any,
    tenantId: string,
    hotelId: string
  ): Promise<ServiceBooking> {
    const booking = await this.findOneServiceBooking(id, tenantId, hotelId);

    // Recalculate total if quantity changes
    if (updateData.quantity && updateData.quantity !== booking.quantity) {
      updateData.totalAmount = booking.unitPrice * updateData.quantity;
    }

    Object.assign(booking, updateData);
    return this.serviceBookingRepository.save(booking);
  }

  async removeServiceBooking(
    id: string,
    tenantId: string,
    hotelId: string
  ): Promise<void> {
    const booking = await this.findOneServiceBooking(id, tenantId, hotelId);
    await this.serviceBookingRepository.remove(booking);
  }

  // Statistics Operations
  async getAdditionalServicesStats(tenantId: string, hotelId: string): Promise<any> {
    const [
      totalServices,
      activeServices,
      totalBookings,
      monthlyRevenue,
      topServices,
      categoryBreakdown,
      revenueByMonth
    ] = await Promise.all([
      this.additionalServiceRepository.count({
        where: { tenantId, hotelId }
      }),
      this.additionalServiceRepository.count({
        where: { tenantId, hotelId, isActive: true }
      }),
      this.serviceBookingRepository.count({
        where: { tenantId, hotelId }
      }),
      this.serviceBookingRepository
        .createQueryBuilder('booking')
        .select('SUM(booking.totalAmount)', 'revenue')
        .where('booking.tenantId = :tenantId', { tenantId })
        .andWhere('booking.hotelId = :hotelId', { hotelId })
        .andWhere('booking.serviceDate >= :startDate', { 
          startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0] 
        })
        .getRawOne(),
      this.serviceBookingRepository
        .createQueryBuilder('booking')
        .leftJoin('booking.service', 'service')
        .select('service.name', 'name')
        .addSelect('COUNT(booking.id)', 'bookings')
        .addSelect('SUM(booking.totalAmount)', 'revenue')
        .where('booking.tenantId = :tenantId', { tenantId })
        .andWhere('booking.hotelId = :hotelId', { hotelId })
        .groupBy('service.id')
        .addGroupBy('service.name')
        .orderBy('COUNT(booking.id)', 'DESC')
        .limit(5)
        .getRawMany(),
      this.additionalServiceRepository
        .createQueryBuilder('service')
        .leftJoin('ServiceBooking', 'booking', 'booking.serviceId = service.id AND booking.tenantId = :tenantId AND booking.hotelId = :hotelId', { tenantId, hotelId })
        .select('service.category', 'category')
        .addSelect('COUNT(DISTINCT service.id)', 'count')
        .addSelect('COALESCE(SUM(booking.totalAmount), 0)', 'revenue')
        .where('service.tenantId = :tenantId', { tenantId })
        .andWhere('service.hotelId = :hotelId', { hotelId })
        .groupBy('service.category')
        .getRawMany(),
      this.serviceBookingRepository
        .createQueryBuilder('booking')
        .select("TO_CHAR(booking.serviceDate, 'YYYY-MM')", 'month')
        .addSelect('SUM(booking.totalAmount)', 'revenue')
        .where('booking.tenantId = :tenantId', { tenantId })
        .andWhere('booking.hotelId = :hotelId', { hotelId })
        .andWhere('booking.serviceDate >= :startDate', { 
          startDate: new Date(new Date().getFullYear() - 1, new Date().getMonth(), 1).toISOString().split('T')[0] 
        })
        .groupBy("TO_CHAR(booking.serviceDate, 'YYYY-MM')")
        .orderBy("TO_CHAR(booking.serviceDate, 'YYYY-MM')", 'ASC')
        .getRawMany()
    ]);

    // Format data
    const formattedTopServices = topServices.map(service => ({
      name: service.name,
      bookings: parseInt(service.bookings),
      revenue: parseFloat(service.revenue || 0)
    }));

    const formattedCategoryBreakdown = {};
    categoryBreakdown.forEach(cat => {
      formattedCategoryBreakdown[cat.category] = {
        count: parseInt(cat.count),
        revenue: parseFloat(cat.revenue || 0)
      };
    });

    const formattedRevenueByMonth = {};
    revenueByMonth.forEach(month => {
      formattedRevenueByMonth[month.month] = parseFloat(month.revenue || 0);
    });

    return {
      totalServices,
      activeServices,
      totalBookings,
      monthlyRevenue: parseFloat(monthlyRevenue?.revenue || 0),
      topServices: formattedTopServices,
      categoryBreakdown: formattedCategoryBreakdown,
      revenueByMonth: formattedRevenueByMonth
    };
  }
}