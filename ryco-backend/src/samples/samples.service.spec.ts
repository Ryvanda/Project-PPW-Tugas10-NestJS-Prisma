import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SamplesService } from './samples.service.js';

describe('SamplesService', () => {
  let service: SamplesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SamplesService],
    }).compile();

    service = module.get<SamplesService>(SamplesService);
  });

  it('should be defined and seeded with 4 initial samples', () => {
    expect(service).toBeDefined();
    expect(service.findAll()).toHaveLength(4);
  });

  it('should filter samples by status and commodity', () => {
    const pending = service.findAll('Pending Review');
    expect(pending).toHaveLength(2);

    const nutmeg = service.findAll(undefined, 'Nutmeg');
    expect(nutmeg).toHaveLength(1);
    expect(nutmeg[0].id).toBe('SMPL-101');
  });

  it('should create a new sample with generated id and derived weightGrams', () => {
    const created = service.create({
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
    expect(service.findAll()).toHaveLength(5);
  });

  it('should throw NotFoundException when sample id does not exist', () => {
    expect(() => service.findOne('SMPL-999')).toThrow(NotFoundException);
    expect(() =>
      service.update('SMPL-999', { status: 'Delivered' }),
    ).toThrow(NotFoundException);
    expect(() => service.remove('SMPL-999')).toThrow(NotFoundException);
  });

  it('should throw ConflictException on duplicate AWB or active duplicate pending sample', () => {
    expect(() =>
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
    ).toThrow(ConflictException);

    expect(() =>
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
    ).toThrow(ConflictException);
  });

  it('should update and remove an existing sample', () => {
    const updated = service.update('SMPL-101', {
      status: 'Shipped / Dispatched',
      dispatchNotes: 'Airway bill issued and courier picked up package.',
    });

    expect(updated.status).toBe('Shipped / Dispatched');
    expect(updated.dispatchNotes).toContain('Airway bill issued');

    const removed = service.remove('SMPL-101');
    expect(removed.deleted).toBe(true);
    expect(removed.id).toBe('SMPL-101');
    expect(service.findAll()).toHaveLength(3);
  });
});
