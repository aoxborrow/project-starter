import { render, screen } from '@testing-library/react';
import { BackendStatus } from './BackendStatus';

describe('BackendStatus', () => {
  it('shows the backend online', async () => {
    const health = { ok: true, startedAt: new Date().toISOString() };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(health)));
    render(<BackendStatus />);
    expect(await screen.findByText('Backend online')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/health', expect.anything());
  });

  it('shows the backend offline when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('refused')));
    render(<BackendStatus />);
    expect(await screen.findByText('Backend offline')).toBeInTheDocument();
  });
});
