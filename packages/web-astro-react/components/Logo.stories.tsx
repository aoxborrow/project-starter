import type { Meta, StoryObj } from '@aoxborrow/stylebook/csf';
import { Logo } from '@/components/Logo';

const meta = {
  title: 'Content/Logo',
  component: Logo,
  args: { className: 'text-3xl' },
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// the font size sets the size of the mark and the name together
export const Small: Story = { args: { className: 'text-base' } };

export const Large: Story = { args: { className: 'text-6xl' } };

// on a card, the hole in the mark shows the card's surface
export const OnCard: Story = {
  render: args => (
    <div className="rounded-lg border bg-card px-6 py-4">
      <Logo {...args} />
    </div>
  ),
};
