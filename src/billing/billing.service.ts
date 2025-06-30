import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdditionalService } from './entities/additional-service.entity';
import { CreateAdditionalServiceDto } from './dto/create-additional-service.dto';
import { UpdateAdditionalServiceDto } from './dto/update-additional-service.dto';

@Injectable()
export class BillingService {
  constructor(
    @InjectRepository(AdditionalService)
    private readonly additionalServiceRepository: Repository<AdditionalService>,
  ) {}

  async createAdditionalService(createServiceDto: CreateAdditionalServiceDto): Promise<AdditionalService> {
    const service = this.additionalServiceRepository.create(createServiceDto);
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
}