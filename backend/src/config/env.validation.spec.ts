import { NodeEnv, validateEnv } from './env.validation';

describe('validateEnv', () => {
  it('accepts valid environment variables and applies defaults', () => {
    const result = validateEnv({
      DATABASE_URL: 'postgresql://ticketra:pass@localhost:5432/ticketra',
      JWT_SECRET: 'super-secret-key',
    });

    expect(result.NODE_ENV).toBe(NodeEnv.Development);
    expect(result.PORT).toBe(3000);
    expect(result.JWT_EXPIRES_IN).toBe('1d');
    expect(result.CORS_ORIGIN).toBe('http://localhost:5173');
  });

  it('throws when required DATABASE_URL or JWT_SECRET is missing', () => {
    expect(() => validateEnv({ JWT_SECRET: 'secret' })).toThrow(
      'Environment validation failed',
    );
    expect(() =>
      validateEnv({
        DATABASE_URL: 'postgresql://ticketra:pass@localhost:5432/ticketra',
      }),
    ).toThrow('Environment validation failed');
  });
});
