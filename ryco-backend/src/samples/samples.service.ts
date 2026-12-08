import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  Prisma,
  Sample as PrismaSample,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { createInitialSamples } from './constants/initial-samples.constant.js';
import {
  parseWeightGrams,
  type SampleStatus,
} from './constants/sample-options.constant.js';
import { CreateSampleDto } from './dto/create-sample.dto.js';
import { UpdateSampleDto } from './dto/update-sample.dto.js';
import { Sample } from './entities/sample.entity.js';

export interface RemoveSampleResult {
  deleted: boolean;
  id: string;
  message: string;
  data: Sample;
}

export interface SampleFilterQuery {
  status?: string;
  commodity?: string;
  country?: string;
  requiresCoa?: boolean;
  minWeightGrams?: number;
}

export interface SampleStatsResult {
  totalSamples: number;
  requiresCoaCount: number;
  totalWeightGrams: number;
  averageWeightGrams: number;
  byStatus: Record<string, number>;
  byCommodity: Array<{ commodity: string; count: number }>;
  byCountry: Array<{ country: string; count: number }>;
}

function toSampleEntity(record: PrismaSample): Sample {
  return Object.assign(new Sample(), {
    ...record,
    status: record.status as SampleStatus,
  });
}

@Injectable()
export class SamplesService {
  constructor(private readonly prisma: PrismaService) {}

  private async generateNextSampleId(): Promise<string> {
    const existingIds = await this.prisma.sample.findMany({
      select: { id: true },
    });

    let maxSequence = 100;
    for (const row of existingIds) {
      const match = /^SMPL-(\d+)$/.exec(row.id);
      if (match) {
        const numeric = Number.parseInt(match[1], 10);
        if (numeric > maxSequence) {
          maxSequence = numeric;
        }
      }
    }

    return `SMPL-${maxSequence + 1}`;
  }

  async create(createSampleDto: CreateSampleDto): Promise<Sample> {
    if (createSampleDto.trackingAwb) {
      const trimmedAwb = createSampleDto.trackingAwb.trim();
      const duplicateAwb = await this.prisma.sample.findFirst({
        where: {
          trackingAwb: {
            equals: trimmedAwb,
            mode: 'insensitive',
          },
        },
      });
      if (duplicateAwb) {
        throw new ConflictException(
          `Nomor resi (AWB) "${createSampleDto.trackingAwb}" sudah terdaftar di sistem.`,
        );
      }
    }

    const trimmedCompany = createSampleDto.companyName.trim();
    const duplicatePending = await this.prisma.sample.findFirst({
      where: {
        companyName: {
          equals: trimmedCompany,
          mode: 'insensitive',
        },
        commodity: createSampleDto.commodity,
        grade: createSampleDto.grade,
        status: 'Pending Review',
      },
    });
    if (duplicatePending) {
      throw new ConflictException(
        `Permintaan sampel aktif untuk "${createSampleDto.companyName}" dengan komoditas "${createSampleDto.commodity}" (${createSampleDto.grade}) masih dalam antrean Pending Review.`,
      );
    }

    const buyerSlug =
      createSampleDto.buyerName
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '.')
        .replace(/[^a-z0-9.]/g, '') || 'buyer';
    const companySlug =
      trimmedCompany.toLowerCase().replace(/[^a-z0-9]/g, '') || 'importer';

    const now = new Date();
    const id = await this.generateNextSampleId();

    const created = await this.prisma.sample.create({
      data: {
        id,
        buyerName: createSampleDto.buyerName.trim(),
        companyName: trimmedCompany,
        email:
          createSampleDto.email?.trim() || `${buyerSlug}@${companySlug}.com`,
        phone: createSampleDto.phone?.trim() || '+62 812-3456-7890',
        country: createSampleDto.country.trim(),
        city: createSampleDto.city?.trim() || 'Destination City',
        postalCode: createSampleDto.postalCode?.trim() || '10001',
        shippingAddress: createSampleDto.shippingAddress.trim(),
        courierService:
          createSampleDto.courierService?.trim() || 'DHL Express International',
        trackingAwb:
          createSampleDto.trackingAwb?.trim() ||
          `DHL-${Date.now().toString().slice(-6)}-ID`,
        commodity: createSampleDto.commodity,
        grade: createSampleDto.grade,
        sampleWeight: createSampleDto.sampleWeight,
        weightGrams:
          createSampleDto.weightGrams ??
          parseWeightGrams(createSampleDto.sampleWeight),
        requiresCoa: createSampleDto.requiresCoa ?? true,
        packagingType:
          createSampleDto.packagingType?.trim() ||
          'Vacuum-Sealed Foil Bag + Outer Rigid Export Box',
        dispatchNotes:
          createSampleDto.dispatchNotes?.trim() ||
          'Permintaan sampel baru dicatat. Menunggu verifikasi tim logistik dan penerbitan COA.',
        requestDate:
          createSampleDto.requestDate || now.toISOString().split('T')[0],
        status: createSampleDto.status ?? 'Pending Review',
      },
    });

    return toSampleEntity(created);
  }

  async findAll(status?: string, commodity?: string): Promise<Sample[]> {
    const where: Prisma.SampleWhereInput = {};

    if (status && status.trim() !== '') {
      where.status = {
        contains: status.trim(),
        mode: 'insensitive',
      };
    }

    if (commodity && commodity.trim() !== '') {
      where.commodity = {
        contains: commodity.trim(),
        mode: 'insensitive',
      };
    }

    const records = await this.prisma.sample.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });

    return records.map(toSampleEntity);
  }

  async findByFilter(filters: SampleFilterQuery): Promise<Sample[]> {
    const where: Prisma.SampleWhereInput = {};

    if (filters.status && filters.status.trim() !== '') {
      where.status = {
        contains: filters.status.trim(),
        mode: 'insensitive',
      };
    }

    if (filters.commodity && filters.commodity.trim() !== '') {
      where.commodity = {
        contains: filters.commodity.trim(),
        mode: 'insensitive',
      };
    }

    if (filters.country && filters.country.trim() !== '') {
      where.country = {
        contains: filters.country.trim(),
        mode: 'insensitive',
      };
    }

    if (typeof filters.requiresCoa === 'boolean') {
      where.requiresCoa = filters.requiresCoa;
    }

    if (
      typeof filters.minWeightGrams === 'number' &&
      !Number.isNaN(filters.minWeightGrams)
    ) {
      where.weightGrams = {
        gte: filters.minWeightGrams,
      };
    }

    const records = await this.prisma.sample.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });

    return records.map(toSampleEntity);
  }

  async getStats(): Promise<SampleStatsResult> {
    const [
      totalSamples,
      requiresCoaCount,
      weightAgg,
      statusGroups,
      commodityGroups,
      countryGroups,
    ] = await Promise.all([
      this.prisma.sample.count(),
      this.prisma.sample.count({ where: { requiresCoa: true } }),
      this.prisma.sample.aggregate({
        _sum: { weightGrams: true },
        _avg: { weightGrams: true },
      }),
      this.prisma.sample.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.sample.groupBy({
        by: ['commodity'],
        _count: { _all: true },
        orderBy: { commodity: 'asc' },
      }),
      this.prisma.sample.groupBy({
        by: ['country'],
        _count: { _all: true },
        orderBy: { country: 'asc' },
      }),
    ]);

    const byStatus: Record<string, number> = {
      'Pending Review': 0,
      'Shipped / Dispatched': 0,
      Delivered: 0,
    };
    for (const group of statusGroups) {
      byStatus[group.status] = group._count._all;
    }

    return {
      totalSamples,
      requiresCoaCount,
      totalWeightGrams: weightAgg._sum.weightGrams ?? 0,
      averageWeightGrams: Math.round(weightAgg._avg.weightGrams ?? 0),
      byStatus,
      byCommodity: commodityGroups.map((group) => ({
        commodity: group.commodity,
        count: group._count._all,
      })),
      byCountry: countryGroups.map((group) => ({
        country: group.country,
        count: group._count._all,
      })),
    };
  }

  async findOne(id: string): Promise<Sample> {
    const sample = await this.prisma.sample.findUnique({ where: { id } });
    if (!sample) {
      throw new NotFoundException(
        `Permintaan sampel dengan ID "${id}" tidak ditemukan.`,
      );
    }
    return toSampleEntity(sample);
  }

  async update(id: string, updateSampleDto: UpdateSampleDto): Promise<Sample> {
    const existing = await this.prisma.sample.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(
        `Permintaan sampel dengan ID "${id}" tidak ditemukan.`,
      );
    }

    if (updateSampleDto.trackingAwb) {
      const trimmedAwb = updateSampleDto.trackingAwb.trim();
      const duplicateAwb = await this.prisma.sample.findFirst({
        where: {
          id: { not: id },
          trackingAwb: {
            equals: trimmedAwb,
            mode: 'insensitive',
          },
        },
      });
      if (duplicateAwb) {
        throw new ConflictException(
          `Nomor resi (AWB) "${updateSampleDto.trackingAwb}" sudah terdaftar pada sampel lain.`,
        );
      }
    }

    const nextSampleWeight =
      updateSampleDto.sampleWeight ?? existing.sampleWeight;
    const nextWeightGrams =
      updateSampleDto.weightGrams !== undefined
        ? updateSampleDto.weightGrams
        : updateSampleDto.sampleWeight
          ? parseWeightGrams(updateSampleDto.sampleWeight)
          : existing.weightGrams;

    const definedUpdates = Object.fromEntries(
      Object.entries(updateSampleDto).filter(
        ([, value]) => value !== undefined,
      ),
    ) as Prisma.SampleUpdateInput;

    const updated = await this.prisma.sample.update({
      where: { id },
      data: {
        ...definedUpdates,
        sampleWeight: nextSampleWeight,
        weightGrams: nextWeightGrams,
      },
    });

    return toSampleEntity(updated);
  }

  async remove(id: string): Promise<RemoveSampleResult> {
    const existing = await this.prisma.sample.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(
        `Permintaan sampel dengan ID "${id}" tidak ditemukan.`,
      );
    }

    const removed = await this.prisma.sample.delete({ where: { id } });
    return {
      deleted: true,
      id,
      message: `Permintaan sampel ${id} berhasil dihapus.`,
      data: toSampleEntity(removed),
    };
  }

  async reset(): Promise<Sample[]> {
    const seedRows = createInitialSamples();
    await this.prisma.$transaction([
      this.prisma.sample.deleteMany(),
      this.prisma.sample.createMany({ data: seedRows }),
    ]);

    return this.findAll();
  }
}
