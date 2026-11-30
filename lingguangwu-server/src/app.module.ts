import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { HealthController } from './health/health.controller';
import { PrismaService } from './prisma.service';
import { JwtGuard } from './common/jwt.guard';
import { AuthModule } from './auth/auth.module';
import { CardsModule } from './cards/cards.module';
import { IdeasModule } from './ideas/ideas.module';
import { WarehouseModule } from './warehouse/warehouse.module';
import { ConfigModule as AppConfigModule } from './config/config.module';
import { DailyModule } from './daily/daily.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule,
    CardsModule,
    IdeasModule,
    WarehouseModule,
    AppConfigModule,
    DailyModule,
  ],
  controllers: [HealthController],
  providers: [
    PrismaService,
    { provide: APP_GUARD, useClass: JwtGuard },
  ],
})
export class AppModule {}
