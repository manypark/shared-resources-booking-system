import { Injectable } from '@nestjs/common';

import type { Clock } from '../../application/contracts/clock.js';

@Injectable()
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
