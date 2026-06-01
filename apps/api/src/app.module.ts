import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthModule } from './modules/health/health.module';
import { PrismaModule } from './modules/prisma/prisma.module';
import { KpiModule } from './modules/kpi/kpi.module';
import { CashflowModule } from './modules/cashflow/cashflow.module';
import { ArApModule } from './modules/ar-ap/ar-ap.module';
import { BudgetModule } from './modules/budget/budget.module';
import { ForecastModule } from './modules/forecast/forecast.module';
import { FxModule } from './modules/fx/fx.module';
import { ConfigureModule } from './modules/configure/configure.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    HealthModule,
    KpiModule,
    CashflowModule,
    ArApModule,
    BudgetModule,
    ForecastModule,
    FxModule,
    ConfigureModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
