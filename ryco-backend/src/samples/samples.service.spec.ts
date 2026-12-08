import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { createInitialSamples } from './constants/initial-samples.constant.js';
import { SamplesService } from './samples.service.js';

function createMockPrismaService() {
  let rows = createInitialSamples();

  const sample = {
    findMany: vi.fn(async (args?: any) => {
      let result = [...rows];
      const where = args?.where;
      if (where?.status?.contains) {
        const needle = where.status.contains.toLowerCase();
        result = result.filter((r) => r.status.toLowerCase().includes(needle));
      }
      if (where?.commodity?.contains) {
        const needle = where.commodity.contains.toLowerCase();
        result = result.filter((r) =>
          r.commodity.toLowerCase().includes(needle),
        );
      }
      if (where?.country?.contains) {
        const needle = where.country.contains.toLowerCase();
        result = result.filter((r) => r.country.toLowerCase().includes(needle));
      }
      if (typeof where?.requiresCoa === 'boolean') {
        result = result.filter((r) => r.requiresCoa === where.requiresCoa);
      }
      if (where?.weightGrams?.gte !== undefined) {
        result = result.filter((r) => r.weightGrams >= where.weightGrams.gte);
      }
      result.sort((a, b) => {
        const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
        return timeDiff !== 0 ? timeDiff : a.id.localeCompare(b.id);
      });
      if (args?.select?.id) {
        return result.map((r) => ({ id: r.id }));
      }
      return result;
    }),
    findUnique: vi.fn(async ({ where }: any) => {
      return rows.find((r) => r.id === where.id) ?? null;
    }),
    findFirst: vi.fn(async ({ where }: any) => {
      return (
        rows.find((r) => {
          if (where.id?.not && r.id === where.id.not) return false;
          if (
            where.trackingAwb?.equals &&
            r.trackingAwb.toLowerCase() !==
              where.trackingAwb.equals.toLowerCase()
          ) {
            return false;
          }
          if (
            where.companyName?.equals &&
            r.companyName.toLowerCase() !==
              where.companyName.equals.toLowerCase()
          ) {
            return false;
          }
          if (where.commodity && r.commodity !== where.commodity) return false;
          if (where.grade && r.grade !== where.grade) return false;
          if (where.status && r.status !== where.status) return false;
          return true;
        }) ?? null
      );
    }),
    create: vi.fn(async ({ data }: any) => {
      const now = new Date();
      const record = { ...data, createdAt: now, updatedAt: now };
      rows.unshift(record);
      return record;
    }),
    update: vi.fn(async ({ where, data }: any) => {
      const idx = rows.findIndex((r) => r.id === where.id);
      rows[idx] = { ...rows[idx], ...data, updatedAt: new Date() };
      return rows[idx];
    }),
    delete: vi.fn(async ({ where }: any) => {
      const idx = rows.findIndex((r) => r.id === where.id);
      const [removed] = rows.splice(idx, 1);
      return removed;
    }),
    deleteMany: vi.fn(async () => {
      const count = rows.length;
      rows = [];
      return { count };
    }),
    createMany: vi.fn(async ({ data }: any) => {
      rows = [...data];
      return { count: rows.length };
    }),
    count: vi.fn(async (args?: any) => {
      if (args?.where?.requiresCoa !== undefined) {
        return rows.filter((r) => r.requiresCoa === args.where.requiresCoa)
          .length;
      }
      return rows.length;
    }),
    aggregate: vi.fn(async () => {
      const sum = rows.reduce((acc, r) => acc + r.weightGrams, 0);
      return {
        _sum: { weightGrams: sum },
        _avg: { weightGrams: rows.length ? sum / rows.length : 0 },
      };
    }),
    groupBy: vi.fn(async ({ by }: any) => {
      const key = by[0] as keyof (typeof rows)[number];
      const map = new Map<string, number>();
      for (const r of rows) {
        const val = String(r[key]);
        map.set(val, (map.get(val) ?? 0) + 1);
      }
      return Array.from(map.entries()).map(([val, count]) => ({
        [key]: val,
        _count: { _all: count },
      }));
    }),
  };

  return {
    sample,
    $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
  };
}

describe('SamplesService (Prisma ORM)', () => {
  let service: SamplesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SamplesService,
        {
          provide: PrismaService,
          useValue: createMockPrismaService(),
        },
      ],
    }).compile();

    service = module.get<SamplesService>(SamplesService);
  });

  it('should be defined and return 4 seeded samples via Prisma', async () => {
    expect(service).toBeDefined();
    expect(await service.findAll()).toHaveLength(4);
  });

  it('should filter samples by status and commodity using Prisma where', async () => {
    const pending = await service.findAll('Pending Review');
    expect(pending).toHaveLength(2);

    const nutmeg = await service.findAll(undefined, 'Nutmeg');
    expect(nutmeg).toHaveLength(1);
    expect(nutmeg[0].id).toBe('SMPL-101');
  });

  it('should compute sample statistics using Prisma count, aggregate, and groupBy', async () => {
    const stats = await service.getStats();
    expect(stats.totalSamples).toBe(4);
    expect(stats.requiresCoaCount).toBe(4);
    expect(stats.totalWeightGrams).toBe(2250);
    expect(stats.byStatus['Pending Review']).toBe(2);
    expect(stats.byStatus['Shipped / Dispatched']).toBe(1);
    expect(stats.byStatus.Delivered).toBe(1);
  });

  it('should create a new sample with generated id and derived weightGrams', async () => {
    const created = await service.create({
      buyerName: 'Elena Rostova',
      companyName: 'Nordic Spice Imports AB',
      country: 'Sweden',
      shippingAddress: 'Skeppsbron 28, Gamla Stan, 111 30 Stockholm, Sweden',
      commodity: 'Mace (Fuli / Bunga Pala)',
      grade: 'Grade A (Premium)',
      sampleWeight: '500 gram (Standard Evaluation Kit)',
      requiresCoa: true,
    });

    expect(created.id).toBe('SMPL-105');
    expect(created.weightGrams).toBe(500);
    expect(created.requiresCoa).toBe(true);
    expect(created.status).toBe('Pending Review');
    expect(await service.findAll()).toHaveLength(5);
  });

  it('should throw NotFoundException when sample id does not exist', async () => {
    await expect(service.findOne('SMPL-999')).rejects.toThrow(
      NotFoundException,
    );
    await expect(
      service.update('SMPL-999', { status: 'Delivered' }),
    ).rejects.toThrow(NotFoundException);
    await expect(service.remove('SMPL-999')).rejects.toThrow(NotFoundException);
  });

  it('should throw ConflictException on duplicate AWB or active duplicate pending sample', async () => {
    await expect(
      service.create({
        buyerName: 'Duplicate AWB Buyer',
        companyName: 'Test Importer Ltd',
        country: 'United Kingdom',
        shippingAddress: '10 Fleet Street, London EC4Y 1AU, United Kingdom',
        commodity: 'Mace (Fuli / Bunga Pala)',
        grade: 'Grade A (Premium)',
        sampleWeight: '250 gram (Micro-Sample Kit)',
        trackingAwb: 'DHL-9482-1049-DE',
      }),
    ).rejects.toThrow(ConflictException);

    await expect(
      service.create({
        buyerName: 'Hans Schneider',
        companyName: 'Bavaria Spices GmbH',
        country: 'Germany',
        shippingAddress:
          'Industriestrasse 42, Speicherstadt Warehouse #4, 20457 Hamburg, Germany',
        commodity: 'Indonesian Nutmeg (Biji Pala)',
        grade: 'Grade A (Premium)',
        sampleWeight: '500 gram (Standard Evaluation Kit)',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should update and remove an existing sample', async () => {
    const updated = await service.update('SMPL-101', {
      status: 'Shipped / Dispatched',
      dispatchNotes: 'Airway bill issued and courier picked up package.',
    });

    expect(updated.status).toBe('Shipped / Dispatched');
    expect(updated.dispatchNotes).toContain('Airway bill issued');

    const removed = await service.remove('SMPL-101');
    expect(removed.deleted).toBe(true);
    expect(removed.id).toBe('SMPL-101');
    expect(await service.findAll()).toHaveLength(3);
  });
});
