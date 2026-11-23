import { Test, TestingModule } from '@nestjs/testing';
import { SamplesController } from './samples.controller.js';
import { SamplesService } from './samples.service.js';

describe('SamplesController', () => {
  let controller: SamplesController;
  let service: SamplesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SamplesController],
      providers: [SamplesService],
    }).compile();

    controller = module.get<SamplesController>(SamplesController);
    service = module.get<SamplesService>(SamplesService);
  });

  it('should be defined with injected SamplesService', () => {
    expect(controller).toBeDefined();
    expect(service).toBeDefined();
  });

  it('should delegate CRUD operations to SamplesService', () => {
    expect(controller.findAll()).toHaveLength(4);
    expect(controller.findOne('SMPL-101').companyName).toBe(
      'Bavaria Spices GmbH',
    );

    const created = controller.create({
      buyerName: 'Elena Rostova',
      companyName: 'Nordic Spice Imports AB',
      country: 'Sweden',
      shippingAddress: 'Skeppsbron 28, Gamla Stan, 111 30 Stockholm, Sweden',
      commodity: 'Mace (Fuli / Bunga Pala)',
      grade: 'Grade A (Premium)',
      sampleWeight: '500 gram (Standard Evaluation Kit)',
    });
    expect(created.id).toBe('SMPL-105');

    const updated = controller.update('SMPL-105', { status: 'Delivered' });
    expect(updated.status).toBe('Delivered');

    const removed = controller.remove('SMPL-105');
    expect(removed.deleted).toBe(true);
  });
});
