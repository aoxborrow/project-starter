// the stock components' own bugs that the style script fixes (scripts/shadcn-style.ts, RULES):
// each test fails on the component as the CLI wrote it
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Calendar } from '@/components/ui/calendar';
import { SidebarProvider, SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', Observer);
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

const thumbs = (container: HTMLElement) =>
  container.querySelectorAll('[data-slot="slider-thumb"]').length;

describe('Slider', () => {
  test('a single value is one thumb', () => {
    expect(thumbs(render(<Slider defaultValue={50} />).container)).toBe(1);
    expect(thumbs(render(<Slider value={30} onValueChange={() => {}} />).container)).toBe(1);
  });

  test('an array is a thumb for each value', () => {
    expect(thumbs(render(<Slider defaultValue={[40]} />).container)).toBe(1);
    expect(thumbs(render(<Slider defaultValue={[20, 80]} />).container)).toBe(2);
  });
});

function SidebarState() {
  const { open } = useSidebar();
  return <output>{open ? 'open' : 'closed'}</output>;
}

describe('SidebarProvider', () => {
  test('with onOpenChange and no open prop, it still keeps its own state', () => {
    const changes: boolean[] = [];
    render(
      <SidebarProvider onOpenChange={open => changes.push(open)}>
        <SidebarTrigger />
        <SidebarState />
      </SidebarProvider>
    );
    expect(screen.getByRole('status').textContent).toBe('open');
    fireEvent.click(screen.getByRole('button'));
    expect(changes).toEqual([false]);
    expect(screen.getByRole('status').textContent).toBe('closed');
  });

  test('with an open prop, the prop decides', () => {
    render(
      <SidebarProvider open onOpenChange={() => {}}>
        <SidebarTrigger />
        <SidebarState />
      </SidebarProvider>
    );
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('status').textContent).toBe('open');
  });
});

describe('Tabs', () => {
  test('a vertical one tells the primitive so', () => {
    render(
      <Tabs orientation="vertical" defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
          <TabsTrigger value="b">B</TabsTrigger>
        </TabsList>
      </Tabs>
    );
    expect(screen.getByRole('tablist').getAttribute('aria-orientation')).toBe('vertical');
  });
});

describe('ToggleGroup', () => {
  test('a vertical one moves between its items with the down arrow', async () => {
    render(
      <ToggleGroup orientation="vertical">
        <ToggleGroupItem value="a">A</ToggleGroupItem>
        <ToggleGroupItem value="b">B</ToggleGroupItem>
      </ToggleGroup>
    );
    const [first, second] = screen.getAllByRole('button');
    act(() => first.focus());
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    await waitFor(() => expect(document.activeElement).toBe(second));
  });
});

describe('Calendar', () => {
  test('focus follows the day the keyboard moves to', () => {
    const { container } = render(<Calendar mode="single" defaultMonth={new Date(2026, 0, 1)} />);
    const day = (date: number) =>
      container.querySelector<HTMLButtonElement>(
        `button[data-day="${new Date(2026, 0, date).toLocaleDateString()}"]`
      )!;
    act(() => day(14).focus());
    fireEvent.keyDown(day(14), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(day(15));
  });
});
