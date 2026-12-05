import { describe, expect, it } from 'vitest';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('returns the public health contract', () => {
    expect(new HealthController().getHealth()).toEqual({ status: 'ok' });
  });
});
