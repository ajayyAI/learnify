import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    async onModuleInit() {
        try {
            await this.$connect();
            console.log('✅ Successfully connected to database');
        } catch (error) {
            console.error('❌ Database connection error:', error);
            throw error;
        }
    }

    async onModuleDestroy() {
        try {
            await this.$disconnect();
            console.log('🔌 Successfully disconnected from database');
        } catch (error) {
            console.error('❌ Database disconnection error:', error);
            throw error;
        }
    }
}
