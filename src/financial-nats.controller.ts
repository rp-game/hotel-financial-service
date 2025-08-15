import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { BillingService } from './billing/billing.service';

@Controller()
export class FinancialNatsController {
  private readonly logger = new Logger(FinancialNatsController.name);

  constructor(private readonly billingService: BillingService) {}

  @MessagePattern('additional-services.service.findAll')
  async findAllAdditionalServices(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.service.findAll request:', data);
      const { tenantId, hotelId, ...options } = data;
      
      if (!tenantId || !hotelId) {
        return {
          success: false,
          error: 'tenantId and hotelId are required'
        };
      }

      const result = await this.billingService.findAllAdditionalServices(tenantId, hotelId, options);
      
      return {
        success: true,
        ...result
      };
    } catch (error) {
      this.logger.error(`Failed to get additional services: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @MessagePattern('additional-services.service.findOne')
  async findOneAdditionalService(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.service.findOne request:', data);
      const { id, tenantId, hotelId } = data;
      
      if (!id || !tenantId || !hotelId) {
        return {
          success: false,
          error: 'id, tenantId and hotelId are required'
        };
      }

      const result = await this.billingService.findOneAdditionalService(id, tenantId, hotelId);
      
      return {
        success: true,
        data: result
      };
    } catch (error) {
      this.logger.error(`Failed to get additional service: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @MessagePattern('additional-services.service.create')
  async createAdditionalService(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.service.create request:', data);
      
      const result = await this.billingService.createAdditionalService(data);
      
      return {
        success: true,
        data: result
      };
    } catch (error) {
      this.logger.error(`Failed to create additional service: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @MessagePattern('additional-services.service.update')
  async updateAdditionalService(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.service.update request:', data);
      const { id, tenantId, hotelId, ...updateData } = data;
      
      if (!id || !tenantId || !hotelId) {
        return {
          success: false,
          error: 'id, tenantId and hotelId are required'
        };
      }

      const result = await this.billingService.updateAdditionalService(id, updateData, tenantId, hotelId);
      
      return {
        success: true,
        data: result
      };
    } catch (error) {
      this.logger.error(`Failed to update additional service: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @MessagePattern('additional-services.service.delete')
  async deleteAdditionalService(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.service.delete request:', data);
      const { id, tenantId, hotelId } = data;
      
      if (!id || !tenantId || !hotelId) {
        return {
          success: false,
          error: 'id, tenantId and hotelId are required'
        };
      }

      await this.billingService.removeAdditionalService(id, tenantId, hotelId);
      
      return {
        success: true,
        message: `Additional service ${id} deleted successfully`
      };
    } catch (error) {
      this.logger.error(`Failed to delete additional service: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @MessagePattern('additional-services.categories')
  async getServiceCategories(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.categories request:', data);
      const { tenantId, hotelId } = data;
      
      if (!tenantId || !hotelId) {
        return {
          success: false,
          error: 'tenantId and hotelId are required'
        };
      }

      const result = await this.billingService.getServiceCategories(tenantId, hotelId);
      
      return {
        success: true,
        data: result
      };
    } catch (error) {
      this.logger.error(`Failed to get service categories: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @MessagePattern('additional-services.stats')
  async getAdditionalServicesStats(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.stats request:', data);
      const { tenantId, hotelId } = data;
      
      if (!tenantId || !hotelId) {
        return {
          success: false,
          error: 'tenantId and hotelId are required'
        };
      }

      const stats = await this.billingService.getAdditionalServicesStats(tenantId, hotelId);
      
      return {
        success: true,
        data: stats
      };
    } catch (error) {
      this.logger.error(`Failed to get additional services stats: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Service Booking NATS patterns - Real implementations
  @MessagePattern('additional-services.booking.findAll')
  async findAllServiceBookings(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.booking.findAll request:', data);
      const { tenantId, hotelId, ...options } = data;
      
      if (!tenantId || !hotelId) {
        return {
          success: false,
          error: 'tenantId and hotelId are required'
        };
      }

      const result = await this.billingService.findAllServiceBookings(tenantId, hotelId, options);
      
      return {
        success: true,
        ...result
      };
    } catch (error) {
      this.logger.error(`Failed to get service bookings: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @MessagePattern('additional-services.booking.findOne')
  async findOneServiceBooking(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.booking.findOne request:', data);
      const { id, tenantId, hotelId } = data;
      
      if (!id || !tenantId || !hotelId) {
        return {
          success: false,
          error: 'id, tenantId and hotelId are required'
        };
      }

      const result = await this.billingService.findOneServiceBooking(id, tenantId, hotelId);
      
      return {
        success: true,
        data: result
      };
    } catch (error) {
      this.logger.error(`Failed to get service booking: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @MessagePattern('additional-services.booking.create')
  async createServiceBooking(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.booking.create request:', data);
      
      const result = await this.billingService.createServiceBooking(data);
      
      return {
        success: true,
        data: result
      };
    } catch (error) {
      this.logger.error(`Failed to create service booking: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @MessagePattern('additional-services.booking.update')
  async updateServiceBooking(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.booking.update request:', data);
      const { id, tenantId, hotelId, updateBookingDto, ...updateData } = data;
      
      if (!id || !tenantId || !hotelId) {
        return {
          success: false,
          error: 'id, tenantId and hotelId are required'
        };
      }

      const finalUpdateData = updateBookingDto || updateData;
      const result = await this.billingService.updateServiceBooking(id, finalUpdateData, tenantId, hotelId);
      
      return {
        success: true,
        data: result
      };
    } catch (error) {
      this.logger.error(`Failed to update service booking: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }

  @MessagePattern('additional-services.booking.remove')
  async deleteServiceBooking(@Payload() data: any) {
    try {
      this.logger.log('Received additional-services.booking.remove request:', data);
      const { id, tenantId, hotelId } = data;
      
      if (!id || !tenantId || !hotelId) {
        return {
          success: false,
          error: 'id, tenantId and hotelId are required'
        };
      }

      await this.billingService.removeServiceBooking(id, tenantId, hotelId);
      
      return {
        success: true,
        message: `Service booking ${id} deleted successfully`
      };
    } catch (error) {
      this.logger.error(`Failed to delete service booking: ${error.message}`, error.stack);
      return {
        success: false,
        error: error.message
      };
    }
  }
}