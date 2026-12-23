import { Module } from '@nestjs/common';
import { CouponsModule } from '../coupons/coupons.module';
import { RevenueModule } from '../revenue/revenue.module';
import { TaxModule } from '../tax/tax.module';
import { UsageModule } from '../usage/usage.module';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';

@Module({
  imports: [CouponsModule, TaxModule, UsageModule, RevenueModule],
  controllers: [InvoicesController],
  providers: [InvoicesService],
  exports: [InvoicesService],
})
export class InvoicesModule {}
