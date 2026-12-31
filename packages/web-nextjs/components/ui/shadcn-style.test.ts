// @vitest-environment node
import fs from 'node:fs';
import {
  buildComponent,
  deadPairs,
  listOutputs,
  listStock,
  outputPath,
  VERSIONS_FILE,
} from '@/scripts/shadcn-style';

// every shadcn component in components/ui/ is the style script's output from its stock copy
// (README.md, UI components): add with `ui:add`, restyle by changing a rule
// and running `ui:style`, never by editing the output
describe('shadcn style', () => {
  const stock = listStock();
  const outputs = listOutputs();

  it('has a stock copy for every component, and a component for every stock copy', () => {
    expect(outputs.filter(name => !stock.includes(name))).toEqual([]);
    expect(stock.filter(name => !outputs.includes(name))).toEqual([]);
  });

  it('records where every stock copy came from', () => {
    const versions = fs.existsSync(VERSIONS_FILE)
      ? (JSON.parse(fs.readFileSync(VERSIONS_FILE, 'utf8')) as Record<string, unknown>)
      : {};
    expect(Object.keys(versions).sort()).toEqual(stock);
  });

  it('has no class pair that matches nothing', () => {
    expect(deadPairs()).toEqual([]);
  });

  // the first rebuild starts ESLint with type information, which takes several seconds
  it.each(stock)(
    '%s matches a rebuild from its stock copy',
    async name => {
      const { output } = await buildComponent(name);
      expect(fs.readFileSync(outputPath(name), 'utf8')).toBe(output);
    },
    60_000
  );
});
