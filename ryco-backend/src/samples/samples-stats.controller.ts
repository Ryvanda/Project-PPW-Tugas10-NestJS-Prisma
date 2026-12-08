import { Controller, Get, Query } from '@nestjs/common';
import { SamplesService } from './samples.service.js';

/**
 * Bonus advanced-query endpoints (Bab 10 - Prisma count/groupBy/aggregate & multi-field where).
 * Registered before SamplesController in SamplesModule so static paths (/samples/stats,
 * /samples/filter) resolve before /samples/:id without modifying SamplesController from Bab 9.
 */
@Controller('samples')
export class SamplesStatsController {
  constructor(private readonly samplesService: SamplesService) {}

  @Get('stats')
  getStats() {
    return this.samplesService.getStats();
  }

  @Get('filter')
  filter(
    @Query('status') status?: string,
    @Query('commodity') commodity?: string,
    @Query('country') country?: string,
    @Query('requiresCoa') requiresCoa?: string,
    @Query('minWeightGrams') minWeightGrams?: string,
  ) {
    const parsedRequiresCoa =
      requiresCoa === undefined
        ? undefined
        : requiresCoa.toLowerCase() === 'true'
          ? true
          : requiresCoa.toLowerCase() === 'false'
            ? false
            : undefined;

    const parsedMinWeight =
      minWeightGrams !== undefined && minWeightGrams.trim() !== ''
        ? Number.parseInt(minWeightGrams, 10)
        : undefined;

    return this.samplesService.findByFilter({
      status,
      commodity,
      country,
      requiresCoa: parsedRequiresCoa,
      minWeightGrams: parsedMinWeight,
    });
  }
}
