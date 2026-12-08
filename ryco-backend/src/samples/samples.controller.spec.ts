import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { createInitialSamples } from './constants/initial-samples.constant.js';
import { SamplesController } from './samples.controller.js';
import { SamplesService } from './samples.service.js';

describe('SamplesController', () => {
  let controller: SamplesController;
  let service: SamplesService;

  beforeEach(async () => {
    const initial = createInitialSamples();
    const mockService = {
      findAll: vi.fn(async () => initial),
      findOne: vi.fn(async (id: string) =>
        initial.find((item) => item.id === id),
      ),
      create: vi.fn(async (dto) => ({
        ...initial[0],
        ...dto,
        id: 'SMPL-105',
      })),
      update: vi.fn(async (id: string, dto) => ({
        ...initial[0],
        ...dto,
        id,
      })),
      remove: vi.fn(async (id: string) => ({
        deleted: true,
        id,
        message: `Permintaan sampel ${id} berhasil dihapus.`,
        data: initial[0],
      })),
      reset: vi.fn(async () => initial),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SamplesController],
      providers: [
        {
          provide: SamplesService,
          useValue: mockService,
        },
      ],
    }).compile();

    controller = module.get<SamplesController>(SamplesController);
    service = module.get<SamplesService>(SamplesService);
  });

  it('should be defined with injected SamplesService', () => {
    expect(controller).toBeDefined();
    expect(service).toBeDefined();
  });

  it('should delegate CRUD operations to SamplesService without controller changes', async () => {
    expect(await controller.findAll()).toHaveLength(4);
    expect((await controller.findOne('SMPL-101')).companyName).toBe(
      'Bavaria Spices GmbH',
    );

    const created = await controller.create({
      buyerName: 'Elena Rostova',
      companyName: 'Nordic Spice Imports AB',
      country: 'Sweden',
      shippingAddress: 'Skeppsbron 28, Gamla Stan, 111 30 Stockholm, Sweden',
      commodity: 'Mace (Fuli / Bunga Pala)',
      grade: 'Grade A (Premium)',
      sampleWeight: '500 gram (Standard Evaluation Kit)',
    });
    expect(created.id).toBe('SMPL-105');

    const updated = await controller.update('SMPL-105', {
      status: 'Delivered',
    });
    expect(updated.status).toBe('Delivered');

    const removed = await controller.remove('SMPL-105');
    expect(removed.deleted).toBe(true);
  });
});
