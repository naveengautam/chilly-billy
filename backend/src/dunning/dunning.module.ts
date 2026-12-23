import { Module } from '@nestjs/common';
import { DunningController } from './dunning.controller';
import { DunningService } from './dunning.service';

@Module({
  controllers: [DunningController],
  providers: [DunningService],
  exports: [DunningService],
})
export class DunningModule {}
