// @vitest-environment node
import { check } from '@aoxborrow/stylebook/checks';

// the stylebook's rules (/stylebook): every stock component has stories, every stories file has
// a title of its own with a category, and the site uses each of its own components listed there
test('the stylebook has no problems', async () => {
  expect(await check(import.meta.dirname)).toEqual([]);
});
