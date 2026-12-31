import { fireEvent, render, screen } from '@testing-library/react';
import { ApiStatus } from './ApiStatus';

it('shows whether the API is up, and checks again on a click', async () => {
  const health = { ok: true, startedAt: new Date().toISOString() };
  const fetchMock = vi
    .fn()
    .mockRejectedValueOnce(new Error('refused'))
    .mockResolvedValueOnce(Response.json(health));
  vi.stubGlobal('fetch', fetchMock);

  render(<ApiStatus />);
  expect(await screen.findByText('API offline')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
  expect(await screen.findByText('API online')).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/health', expect.anything());
});
