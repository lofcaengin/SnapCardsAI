import { assertEmulatorsReachable, resolveEmulatorConfig } from './config';

describe('firebase emulator config', () => {
  const previous = process.env.REACT_APP_USE_FIREBASE_EMULATOR;

  afterEach(() => {
    if (previous === undefined) delete process.env.REACT_APP_USE_FIREBASE_EMULATOR;
    else process.env.REACT_APP_USE_FIREBASE_EMULATOR = previous;
  });

  test('production ignores the emulator flag', () => {
    expect(resolveEmulatorConfig({
      NODE_ENV: 'production',
      REACT_APP_USE_FIREBASE_EMULATOR: 'true',
    })).toBeNull();
  });

  test('development without the flag leaves production config alone', () => {
    expect(resolveEmulatorConfig({ NODE_ENV: 'development' })).toBeNull();
  });

  test('a non-loopback host is rejected', () => {
    expect(() => resolveEmulatorConfig({
      NODE_ENV: 'development',
      REACT_APP_USE_FIREBASE_EMULATOR: 'true',
      REACT_APP_FIREBASE_AUTH_EMULATOR_HOST: 'example.com:9099',
    })).toThrow(/127\.0\.0\.1/);
  });

  test('an unreachable emulator refuses to continue', async () => {
    process.env.REACT_APP_USE_FIREBASE_EMULATOR = 'true';
    await expect(assertEmulatorsReachable(async () => {
      throw new Error('connect ECONNREFUSED');
    })).rejects.toThrow(/Refusing to continue/);
  });
});
