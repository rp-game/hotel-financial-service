import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateAdditionalServicesAndCreateServiceBookings1753701000000 implements MigrationInterface {
    name = 'UpdateAdditionalServicesAndCreateServiceBookings1753701000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Drop existing additional_services table if exists and recreate with new schema
        await queryRunner.query(`DROP TABLE IF EXISTS "additional_services" CASCADE`);
        
        // Create additional_services table with new schema
        await queryRunner.query(`
            CREATE TABLE "additional_services" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "tenant_id" varchar NOT NULL,
                "hotel_id" varchar NOT NULL,
                "name" varchar NOT NULL,
                "description" text,
                "service_type" character varying NOT NULL DEFAULT 'ONE_TIME',
                "category" character varying NOT NULL DEFAULT 'OTHER',
                "base_price" numeric(10,2) NOT NULL,
                "tax_rate" numeric(5,4) NOT NULL DEFAULT 0.1,
                "final_price" numeric(10,2) NOT NULL,
                "pricing_type" character varying NOT NULL DEFAULT 'FIXED',
                "requires_booking" boolean NOT NULL DEFAULT false,
                "is_active" boolean NOT NULL DEFAULT true,
                "is_available" boolean NOT NULL DEFAULT true,
                "max_quantity" integer,
                "available_from" date,
                "available_to" date,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_additional_services" PRIMARY KEY ("id")
            )
        `);

        // Create service_bookings table
        await queryRunner.query(`
            CREATE TABLE "service_bookings" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "tenant_id" varchar NOT NULL,
                "hotel_id" varchar NOT NULL,
                "service_id" uuid NOT NULL,
                "customer_name" varchar NOT NULL,
                "customer_email" varchar NOT NULL,
                "customer_phone" varchar,
                "booking_id" varchar,
                "room_number" varchar,
                "service_date" date NOT NULL,
                "quantity" integer NOT NULL DEFAULT 1,
                "unit_price" numeric(10,2) NOT NULL,
                "total_amount" numeric(10,2) NOT NULL,
                "status" character varying NOT NULL DEFAULT 'PENDING',
                "notes" text,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_service_bookings" PRIMARY KEY ("id")
            )
        `);

        // Add foreign key constraint
        await queryRunner.query(`
            ALTER TABLE "service_bookings" 
            ADD CONSTRAINT "FK_service_bookings_service_id" 
            FOREIGN KEY ("service_id") REFERENCES "additional_services"("id") ON DELETE CASCADE
        `);

        // Create indexes for better performance
        await queryRunner.query(`CREATE INDEX "IDX_additional_services_tenant_hotel" ON "additional_services" ("tenant_id", "hotel_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_additional_services_category" ON "additional_services" ("category")`);
        await queryRunner.query(`CREATE INDEX "IDX_additional_services_active" ON "additional_services" ("is_active")`);
        
        await queryRunner.query(`CREATE INDEX "IDX_service_bookings_tenant_hotel" ON "service_bookings" ("tenant_id", "hotel_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_service_bookings_service_id" ON "service_bookings" ("service_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_service_bookings_status" ON "service_bookings" ("status")`);
        await queryRunner.query(`CREATE INDEX "IDX_service_bookings_service_date" ON "service_bookings" ("service_date")`);

        // Add CHECK constraints for enums
        await queryRunner.query(`
            ALTER TABLE "additional_services" 
            ADD CONSTRAINT "CHK_service_type" 
            CHECK ("service_type" IN ('ONE_TIME', 'RECURRING', 'ON_DEMAND'))
        `);

        await queryRunner.query(`
            ALTER TABLE "additional_services" 
            ADD CONSTRAINT "CHK_category" 
            CHECK ("category" IN ('ROOM_SERVICE', 'SPA_WELLNESS', 'TRANSPORTATION', 'FOOD_BEVERAGE', 'LAUNDRY_CLEANING', 'BUSINESS_SERVICES', 'ENTERTAINMENT', 'CONCIERGE', 'PET_SERVICES', 'OTHER'))
        `);

        await queryRunner.query(`
            ALTER TABLE "additional_services" 
            ADD CONSTRAINT "CHK_pricing_type" 
            CHECK ("pricing_type" IN ('FIXED', 'HOURLY', 'DAILY', 'PACKAGE'))
        `);

        await queryRunner.query(`
            ALTER TABLE "service_bookings" 
            ADD CONSTRAINT "CHK_booking_status" 
            CHECK ("status" IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'))
        `);

        // Insert sample data
        await queryRunner.query(`
            INSERT INTO "additional_services" (
                "tenant_id", "hotel_id", "name", "description", "service_type", "category", 
                "base_price", "tax_rate", "final_price", "pricing_type", "requires_booking", 
                "is_active", "is_available"
            ) VALUES 
            ('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', 'Room Service', 'Food delivery to room', 'ON_DEMAND', 'ROOM_SERVICE', 25.00, 0.1, 27.50, 'FIXED', false, true, true),
            ('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', 'Spa Treatment', 'Relaxing spa services', 'ONE_TIME', 'SPA_WELLNESS', 80.00, 0.1, 88.00, 'FIXED', true, true, true),
            ('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', 'Airport Transfer', 'Transportation to/from airport', 'ONE_TIME', 'TRANSPORTATION', 45.00, 0.1, 49.50, 'FIXED', true, true, true),
            ('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', 'Laundry Service', 'Clothing washing and pressing', 'RECURRING', 'LAUNDRY_CLEANING', 20.00, 0.1, 22.00, 'PACKAGE', false, true, true),
            ('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440002', 'Business Center', 'Printing and office services', 'ON_DEMAND', 'BUSINESS_SERVICES', 15.00, 0.1, 16.50, 'HOURLY', false, true, true)
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraint
        await queryRunner.query(`ALTER TABLE "service_bookings" DROP CONSTRAINT "FK_service_bookings_service_id"`);
        
        // Drop tables
        await queryRunner.query(`DROP TABLE "service_bookings"`);
        await queryRunner.query(`DROP TABLE "additional_services"`);
    }
}