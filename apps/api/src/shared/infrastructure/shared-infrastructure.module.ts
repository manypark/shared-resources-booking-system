import { Module } from '@nestjs/common';

import { SystemClock } from './providers/system-clock.js';
import { UuidIdGenerator } from './providers/uuid-id-generator.js';
import { CLOCK, ID_GENERATOR } from './providers/shared-provider.tokens.js';

@Module({
  providers: [
    SystemClock,
    UuidIdGenerator,
    {
      provide: CLOCK,
      useExisting: SystemClock,
    },
    {
      provide: ID_GENERATOR,
      useExisting: UuidIdGenerator,
    },
  ],
  exports: [
    CLOCK,
    ID_GENERATOR,
  ],
})
export class SharedInfrastructureModule {}
