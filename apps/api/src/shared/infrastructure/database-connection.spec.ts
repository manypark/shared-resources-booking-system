import { Test, TestingModule } from '@nestjs/testing';

import { AppModule } from '../../app.module.js';

import { PrismaService } from './database/prisma.service.js';

describe('PostgreSQL connection', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('should connect to PostgreSQL 18', async () => {
    const result = await prisma.$queryRaw<Array<{ version: string }>>`
      SELECT version() AS version
    `;

    expect(result[0]?.version).toContain('PostgreSQL 18');
  });
});
