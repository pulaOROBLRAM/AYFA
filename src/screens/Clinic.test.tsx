import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../test/axe';
import { renderApp } from '../test/render';

describe('Clinic', () => {
  it('pre-selects the recommended services and keeps the booking count in sync', async () => {
    const user = userEvent.setup();
    renderApp('/clinic', { withResult: true });

    expect(screen.getByRole('checkbox', { name: /chemical peel/i })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /hydrating facial/i })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /microneedling/i })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Book 2 selected' })).toBeEnabled();

    await user.click(screen.getByRole('checkbox', { name: /microneedling/i }));
    expect(screen.getByRole('button', { name: 'Book 3 selected' })).toBeInTheDocument();
  });

  it('disables booking when nothing is selected', async () => {
    const user = userEvent.setup();
    renderApp('/clinic', { withResult: true });

    await user.click(screen.getByRole('checkbox', { name: /chemical peel/i }));
    await user.click(screen.getByRole('checkbox', { name: /hydrating facial/i }));

    expect(screen.getByRole('button', { name: 'Book 0 selected' })).toBeDisabled();
  });

  it('summarizes the patient from the analysis', () => {
    renderApp('/clinic', { withResult: true });
    expect(screen.getByText('Skin score 66 · Focus: dark spots, hydration')).toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = renderApp('/clinic', { withResult: true });
    await expectNoA11yViolations(container);
  });
});
