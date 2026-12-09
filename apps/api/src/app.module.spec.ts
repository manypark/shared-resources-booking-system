import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from './app.module.js';

describe('AppModule', () => {
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('should compile all application modules', () => {
    expect(moduleRef).toBeDefined();
  });
});
