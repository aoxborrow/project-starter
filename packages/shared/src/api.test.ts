import { helloQuerySchema } from './api';

describe('helloQuerySchema', () => {
  it('defaults the name', () => {
    expect(helloQuerySchema.parse({})).toEqual({ name: 'world' });
  });

  it('trims the name and rejects a blank one', () => {
    expect(helloQuerySchema.parse({ name: ' Ada ' })).toEqual({ name: 'Ada' });
    expect(helloQuerySchema.safeParse({ name: '  ' }).success).toBe(false);
  });
});
