import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Core API Endpoints (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.setGlobalPrefix('api/v1');
    await app.init();
  }, 30000);

  afterAll(async () => {
    await app.close();
  });

  // ตรวจสอบว่า response มี envelope { data, meta }
  const expectEnvelope = (body: Record<string, unknown>) => {
    expect(body).toHaveProperty('data');
    expect(body).toHaveProperty('meta');
    const meta = body['meta'] as Record<string, unknown>;
    expect(meta).toHaveProperty('generated_at');
    expect(meta).toHaveProperty('currency');
  };

  it('GET /api/v1/kpi/strip', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/kpi/strip')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(data).toHaveProperty('opening_balance');
    expect(data).toHaveProperty('total_inflow_12m');
    expect(data).toHaveProperty('total_outflow_12m');
    expect(data).toHaveProperty('closing_balance');
    expect(data).toHaveProperty('min_balance_12m');
  });

  it('GET /api/v1/cashflow/matrix', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/cashflow/matrix')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(Array.isArray(data['groups'])).toBe(true);
    expect(Array.isArray(data['periods'])).toBe(true);
    expect(Array.isArray(data['totals_by_period'])).toBe(true);
  });

  it('GET /api/v1/cashflow/waterfall', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/cashflow/waterfall')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(Array.isArray(data['steps'])).toBe(true);
    expect((data['steps'] as unknown[]).length).toBeGreaterThanOrEqual(4);
  });

  it('GET /api/v1/ar-ap/aging?type=ar', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/ar-ap/aging?type=ar')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(data['type']).toBe('ar');
    expect((data['buckets'] as unknown[]).length).toBe(5);
  });

  it('GET /api/v1/ar-ap/aging?type=ap', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/ar-ap/aging?type=ap')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(data['type']).toBe('ap');
    expect((data['buckets'] as unknown[]).length).toBe(5);
  });

  it('GET /api/v1/ar-ap/aging?type=invalid → 400', () =>
    request(app.getHttpServer())
      .get('/api/v1/ar-ap/aging?type=invalid')
      .expect(400));

  it('GET /api/v1/ar-ap/ccc', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/ar-ap/ccc')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(typeof data['dso']).toBe('number');
    expect(typeof data['dpo']).toBe('number');
    expect(typeof data['ccc']).toBe('number');
  });

  it('GET /api/v1/budget/vs-actual?year=2025&period=ytd', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/budget/vs-actual?year=2025&period=ytd')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(Array.isArray(data['rows'])).toBe(true);
    expect(data).toHaveProperty('totals');
  });

  it('GET /api/v1/forecast/pipeline', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/forecast/pipeline')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(Array.isArray(data['rows'])).toBe(true);
    expect(Array.isArray(data['summary_by_source'])).toBe(true);
  });

  it('GET /api/v1/forecast/scenarios', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/forecast/scenarios')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(Array.isArray(data['scenarios'])).toBe(true);
    expect((data['scenarios'] as unknown[]).length).toBeGreaterThanOrEqual(1);
  });

  it('GET /api/v1/fx/latest', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/fx/latest')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(Array.isArray(data['rates'])).toBe(true);
    expect((data['rates'] as unknown[]).length).toBeGreaterThan(0);
  });

  it('GET /api/v1/fx/rates?date=2025-01-15', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/fx/rates?date=2025-01-15')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(data['as_of_date']).toBe('2025-01-15');
    expect(data['base_currency']).toBe('THB');
  });

  // ─── Step 7.1: GL Group Foundation ──────────────────────────────────────

  it('GET /api/v1/cashflow/by-gl-group (actual, default range)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/cashflow/by-gl-group')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(data['type']).toBe('actual');
    expect(Array.isArray(data['groups'])).toBe(true);
    expect(Array.isArray(data['periods'])).toBe(true);
    const groups = data['groups'] as Array<Record<string, unknown>>;
    // all groups must have required fields
    for (const g of groups) {
      expect(typeof g['cf_group']).toBe('string');
      expect(typeof g['cf_group_name_en']).toBe('string');
      expect(typeof g['direction']).toBe('string');
      expect(Array.isArray(g['amounts_by_period'])).toBe(true);
      expect(typeof g['total']).toBe('number');
    }
  });

  it('GET /api/v1/cashflow/by-gl-group?type=forecast&scenario=OPTIMISTIC', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/cashflow/by-gl-group?type=forecast&scenario=OPTIMISTIC')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(data['type']).toBe('forecast');
    expect(data['scenario']).toBe('OPTIMISTIC');
    expect(Array.isArray(data['groups'])).toBe(true);
  });

  it('GET /api/v1/cashflow/partners (default: actual, all groups)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/cashflow/partners')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(data['type']).toBe('actual');
    expect(Array.isArray(data['partners'])).toBe(true);
    const partners = data['partners'] as Array<Record<string, unknown>>;
    for (const p of partners) {
      expect(typeof p['partner_no']).toBe('string');
      expect(typeof p['total_amount']).toBe('number');
      expect(typeof p['transaction_count']).toBe('number');
    }
  });

  it('GET /api/v1/cashflow/documents (default: last 3 months)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/cashflow/documents')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(typeof data['total_count']).toBe('number');
    expect(Array.isArray(data['documents'])).toBe(true);
    const docs = data['documents'] as Array<Record<string, unknown>>;
    for (const d of docs) {
      expect(typeof d['source_doc_no']).toBe('string');
      expect(typeof d['cashflow_date']).toBe('string');
      expect(typeof d['gl_account']).toBe('string');
      expect(typeof d['amount_local']).toBe('number');
    }
  });

  it('GET /api/v1/cashflow/by-gl-group?type=invalid → 400', () =>
    request(app.getHttpServer())
      .get('/api/v1/cashflow/by-gl-group?type=invalid')
      .expect(400));

  // ─── Step 7.2: Granularity Toggle ───────────────────────────────────────

  it('GET /api/v1/cashflow/matrix?granularity=day&from=2025-05-01&to=2025-05-31', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/cashflow/matrix?granularity=day&from=2025-05-01&to=2025-05-31')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(data['granularity']).toBe('day');
    const periods = data['periods'] as string[];
    expect(Array.isArray(periods)).toBe(true);
    expect(periods.length).toBeGreaterThanOrEqual(28);
    expect(periods[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);  // YYYY-MM-DD
  });

  it('GET /api/v1/cashflow/matrix?granularity=year', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/cashflow/matrix?granularity=year')
      .expect(200);
    expectEnvelope(res.body);
    const data = res.body.data as Record<string, unknown>;
    expect(data['granularity']).toBe('year');
    const periods = data['periods'] as string[];
    expect(Array.isArray(periods)).toBe(true);
    expect(periods[0]).toMatch(/^\d{4}$/);  // YYYY only
  });

  it('GET /api/v1/cashflow/matrix?granularity=invalid → 400', () =>
    request(app.getHttpServer())
      .get('/api/v1/cashflow/matrix?granularity=invalid')
      .expect(400));
});
