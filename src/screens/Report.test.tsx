import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../test/axe';
import { renderApp } from '../test/render';

describe('Report', () => {
  it('redirects to the scan when there is no result yet', () => {
    renderApp('/report', { consent: true });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Skin scan');
  });

  it('shows the overall score, focus areas and flags low scores', () => {
    renderApp('/report', { withResult: true });

    expect(screen.getByRole('img', { name: 'Overall skin score: 66 out of 100' })).toBeInTheDocument();
    expect(screen.getByText('Focus areas: dark spots and hydration')).toBeInTheDocument();
    expect(screen.getByText('SAMPLE')).toBeInTheDocument();

    const darkSpots = screen.getByRole('button', { name: /dark spots/i });
    expect(within(darkSpots).getByText('Focus')).toBeInTheDocument();
    const blemishes = screen.getByRole('button', { name: /blemishes/i });
    expect(within(blemishes).getByText('On track')).toBeInTheDocument();
  });

  it('starts on the lowest-scoring concern and switches the explanation on tap', async () => {
    const user = userEvent.setup();
    renderApp('/report', { withResult: true });

    expect(screen.getByRole('button', { name: /dark spots/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: 'Dark spots · 47/100' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /hydration/i }));

    expect(screen.getByRole('button', { name: /hydration/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /dark spots/i })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('heading', { name: 'Hydration · 58/100' })).toBeInTheDocument();
    expect(screen.getByText(/skin looks a little dry/i)).toBeInTheDocument();
  });

  it('links to the routine and clinic screens', () => {
    renderApp('/report', { withResult: true });
    expect(screen.getByRole('link', { name: 'See my product routine' })).toHaveAttribute('href', '/routine');
    expect(screen.getByRole('link', { name: 'See clinic treatments' })).toHaveAttribute('href', '/clinic');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = renderApp('/report', { withResult: true });
    await expectNoA11yViolations(container);
  });
});
