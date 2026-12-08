import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

async function createTestApp(): Promise<INestApplication<App>> {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.init();
  return app;
}

describe('SamplesController + Prisma PostgreSQL (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createTestApp();
    await request(app.getHttpServer()).post('/samples/reset').expect(200);
  });

  afterEach(async () => {
    if (app) {
      await request(app.getHttpServer()).post('/samples/reset').expect(200);
      await app.close();
    }
  });

  it('GET /samples returns initial 4 seeded samples from PostgreSQL', async () => {
    const res = await request(app.getHttpServer()).get('/samples').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(4);
  });

  it('GET /samples/stats and GET /samples/filter execute advanced Prisma queries', async () => {
    const statsRes = await request(app.getHttpServer())
      .get('/samples/stats')
      .expect(200);
    expect(statsRes.body.totalSamples).toBe(4);
    expect(statsRes.body.totalWeightGrams).toBe(2250);
    expect(statsRes.body.byStatus['Pending Review']).toBe(2);

    const filterRes = await request(app.getHttpServer())
      .get('/samples/filter?country=Germany&minWeightGrams=500&requiresCoa=true')
      .expect(200);
    expect(filterRes.body).toHaveLength(1);
    expect(filterRes.body[0].id).toBe('SMPL-101');
  });

  it('GET /samples/:id returns one sample and 404 for unknown id', async () => {
    const found = await request(app.getHttpServer())
      .get('/samples/SMPL-101')
      .expect(200);
    expect(found.body.companyName).toBe('Bavaria Spices GmbH');

    await request(app.getHttpServer()).get('/samples/SMPL-999').expect(404);
  });

  it('POST -> restart server -> PATCH -> DELETE persists permanently in PostgreSQL', async () => {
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

    // 201 Created in PostgreSQL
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

    // Simulate full NestJS server restart: close app and bootstrap a brand new instance
    await app.close();
    app = await createTestApp();

    // Confirm data persisted in PostgreSQL after restart
    const afterRestart = await request(app.getHttpServer())
      .get(`/samples/${createdId}`)
      .expect(200);
    expect(afterRestart.body.companyName).toBe('Nordic Spice Imports AB');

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

    // Confirm deleted from PostgreSQL
    await request(app.getHttpServer()).get(`/samples/${createdId}`).expect(404);
  });
});
