import { Module } from '@nestjs/common';
import { SamplesStatsController } from './samples-stats.controller.js';
import { SamplesController } from './samples.controller.js';
import { SamplesService } from './samples.service.js';

@Module({
  controllers: [SamplesStatsController, SamplesController],
  providers: [SamplesService],
})
export class SamplesModule {}
