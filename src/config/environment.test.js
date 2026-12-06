import {
  apiUrl,
  apiUrlAtBase,
  getApiBaseUrl,
  getRuntimeEnv,
  normalizeBaseUrl,
  shouldMuteBrowserConsole,
} from './environment';

const ENV_KEYS = [
  'NODE_ENV',
  'REACT_APP_RUNTIME_ENV',
  'REACT_APP_API_RELATIVE',
  'REACT_APP_API_BASE_URL',
  'REACT_APP_ENABLE_CONSOLE_LOGS',
];
const ORIGINAL = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));

afterEach(() => {
  ENV_KEYS.forEach((key) => {
    if (ORIGINAL[key] === undefined) delete process.env[key];
    else process.env[key] = ORIGINAL[key];
  });
});

describe('API environment helpers', () => {
  it('strips trailing slashes and blank origins', () => {
    expect(normalizeBaseUrl(null)).toBe('');
    expect(normalizeBaseUrl('  ')).toBe('');
    expect(normalizeBaseUrl('https://shop.example/')).toBe('https://shop.example');
    expect(normalizeBaseUrl('https://shop.example///')).toBe('https://shop.example');
  });

  it('reads an explicit runtime and otherwise follows NODE_ENV', () => {
    delete process.env.REACT_APP_RUNTIME_ENV;
    process.env.NODE_ENV = 'test';
    expect(getRuntimeEnv()).toBe('local');
    process.env.NODE_ENV = 'production';
    expect(getRuntimeEnv()).toBe('live');
    process.env.REACT_APP_RUNTIME_ENV = ' LIVE ';
    expect(getRuntimeEnv()).toBe('live');
    process.env.REACT_APP_RUNTIME_ENV = 'local';
    expect(getRuntimeEnv()).toBe('local');
  });

  it('uses a relative API on Pages and an explicit base when configured', () => {
    process.env.REACT_APP_API_RELATIVE = '1';
    process.env.REACT_APP_API_BASE_URL = 'https://ignored.example';
    expect(getApiBaseUrl()).toBe('');
    expect(apiUrl('api/test')).toBe('/api/test');
    expect(apiUrl('/api/test')).toBe('/api/test');

    delete process.env.REACT_APP_API_RELATIVE;
    process.env.REACT_APP_API_BASE_URL = 'http://localhost:5001/';
    expect(getApiBaseUrl()).toBe('http://localhost:5001');
    expect(apiUrl('/api/send-order-enquiry')).toBe('http://localhost:5001/api/send-order-enquiry');
  });

  it('builds a URL against an explicit origin', () => {
    expect(apiUrlAtBase('', 'api/test')).toBe('/api/test');
    expect(apiUrlAtBase('https://preview.example/', '/api/test')).toBe('https://preview.example/api/test');
  });

  it('mutes the browser console only for production builds that did not opt in', () => {
    process.env.NODE_ENV = 'test';
    expect(shouldMuteBrowserConsole()).toBe(false);
    process.env.NODE_ENV = 'production';
    delete process.env.REACT_APP_ENABLE_CONSOLE_LOGS;
    expect(shouldMuteBrowserConsole()).toBe(true);
    process.env.REACT_APP_ENABLE_CONSOLE_LOGS = 'true';
    expect(shouldMuteBrowserConsole()).toBe(false);
  });
});
