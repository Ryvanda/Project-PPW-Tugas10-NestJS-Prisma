import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('SamplesController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /samples returns initial 4 seeded samples', async () => {
    const res = await request(app.getHttpServer()).get('/samples').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(4);
  });

  it('GET /samples/:id returns one sample and 404 for unknown id', async () => {
    const found = await request(app.getHttpServer())
      .get('/samples/SMPL-101')
      .expect(200);
    expect(found.body.companyName).toBe('Bavaria Spices GmbH');

    await request(app.getHttpServer()).get('/samples/SMPL-999').expect(404);
  });

  it('POST -> PATCH -> DELETE lifecycle works and enforces validation & conflicts', async () => {
    // 400 ValidationPipe error
    await request(app.getHttpServer())
      .post('/samples')
      .send({
        buyerName: 'Al',
        companyName: 'AB',
        email: 'invalid-email',
        country: 'S',
        shippingAddress: 'Short',
        commodity: 'Black Pepper',
        grade: 'Grade Z',
        sampleWeight: '10 gram',
      })
      .expect(400);

    // 409 ConflictException on duplicate AWB
    await request(app.getHttpServer())
      .post('/samples')
      .send({
        buyerName: 'Elena Rostova',
        companyName: 'Nordic Spice Imports AB',
        country: 'Sweden',
        shippingAddress: 'Skeppsbron 28, Gamla Stan, 111 30 Stockholm, Sweden',
        commodity: 'Mace (Fuli / Bunga Pala)',
        grade: 'Grade A (Premium)',
        sampleWeight: '500 gram (Standard Evaluation Kit)',
        trackingAwb: 'DHL-9482-1049-DE',
      })
      .expect(409);

    // 201 Created
    const created = await request(app.getHttpServer())
      .post('/samples')
      .send({
        buyerName: 'Elena Rostova',
        companyName: 'Nordic Spice Imports AB',
        email: 'elena@nordicspice.se',
        country: 'Sweden',
        shippingAddress: 'Skeppsbron 28, Gamla Stan, 111 30 Stockholm, Sweden',
        commodity: 'Mace (Fuli / Bunga Pala)',
        grade: 'Grade A (Premium)',
        sampleWeight: '500 gram (Standard Evaluation Kit)',
        requiresCoa: true,
      })
      .expect(201);

    const createdId = created.body.id as string;
    expect(createdId).toBe('SMPL-105');

    // 200 PATCH update
    const updated = await request(app.getHttpServer())
      .patch(`/samples/${createdId}`)
      .send({
        status: 'Shipped / Dispatched',
        dispatchNotes: 'Dispatched via DHL Express priority air freight.',
      })
      .expect(200);
    expect(updated.body.status).toBe('Shipped / Dispatched');

    // 200 DELETE remove
    const deleted = await request(app.getHttpServer())
      .delete(`/samples/${createdId}`)
      .expect(200);
    expect(deleted.body.deleted).toBe(true);

    // Confirm deleted
    await request(app.getHttpServer()).get(`/samples/${createdId}`).expect(404);
  });
});

