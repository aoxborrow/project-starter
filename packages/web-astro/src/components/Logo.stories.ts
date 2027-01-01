import type { Meta, StoryObj } from '@aoxborrow/stylebook/csf';
import Logo from '@/components/Logo.astro';

const meta = {
  title: 'Content/Logo',
  component: Logo,
  args: { class: 'text-3xl' },
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// the font size sets the size of the mark and the name together
export const Small: Story = { args: { class: 'text-base' } };

export const Large: Story = { args: { class: 'text-6xl' } };
