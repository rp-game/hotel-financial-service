import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  ParseBoolPipe,
} from '@nestjs/common';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiQuery, 
  ApiParam, 
  ApiBearerAuth 
} from '@nestjs/swagger';
import { BillingService } from './billing.service';
import { CreateAdditionalServiceDto } from './dto/create-additional-service.dto';
import { UpdateAdditionalServiceDto } from './dto/update-additional-service.dto';

@ApiTags('Billing')
@ApiBearerAuth()
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('additional-services')
  @ApiOperation({ summary: 'Create a new additional service' })
  @ApiResponse({ status: 201, description: 'Service created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  createAdditionalService(@Body() createServiceDto: CreateAdditionalServiceDto) {
    return this.billingService.createAdditionalService(createServiceDto);
  }

  @Get('additional-services')
  @ApiOperation({ summary: 'Get all additional services for a hotel' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by category' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean, description: 'Filter by active status' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({ status: 200, description: 'List of additional services' })
  findAllAdditionalServices(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
    @Query('category') category?: string,
    @Query('isActive', new ParseBoolPipe({ optional: true })) isActive?: boolean,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.billingService.findAllAdditionalServices(tenantId, hotelId, {
      category,
      isActive,
      page,
      limit,
    });
  }

  @Get('additional-services/categories')
  @ApiOperation({ summary: 'Get all service categories' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'List of service categories' })
  getServiceCategories(
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    return this.billingService.getServiceCategories(tenantId, hotelId);
  }

  @Get('additional-services/:id')
  @ApiOperation({ summary: 'Get an additional service by ID' })
  @ApiParam({ name: 'id', description: 'Service ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Service details' })
  @ApiResponse({ status: 404, description: 'Service not found' })
  findOneAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    return this.billingService.findOneAdditionalService(id, tenantId, hotelId);
  }

  @Patch('additional-services/:id')
  @ApiOperation({ summary: 'Update an additional service' })
  @ApiParam({ name: 'id', description: 'Service ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({ status: 200, description: 'Service updated successfully' })
  @ApiResponse({ status: 404, description: 'Service not found' })
  updateAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateServiceDto: UpdateAdditionalServiceDto,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    return this.billingService.updateAdditionalService(id, updateServiceDto, tenantId, hotelId);
  }

  @Delete('additional-services/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an additional service' })
  @ApiParam({ name: 'id', description: 'Service ID' })
  @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
  @ApiQuery({ name: 'hotelId', required: true, description: 'Hotel ID' })
  @ApiResponse({ status: 204, description: 'Service deleted successfully' })
  @ApiResponse({ status: 404, description: 'Service not found' })
  removeAdditionalService(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('tenantId') tenantId: string,
    @Query('hotelId') hotelId: string,
  ) {
    return this.billingService.removeAdditionalService(id, tenantId, hotelId);
  }
}