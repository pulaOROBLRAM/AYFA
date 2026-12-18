import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../test/axe';
import { renderApp } from '../test/render';

describe('Routine', () => {
  it('shows the morning steps first and the night steps on the other tab', async () => {
    const user = userEvent.setup();
    renderApp('/routine', { withResult: true });

    expect(screen.getByRole('tab', { name: 'Morning' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Step 4 · SPF 50')).toBeInTheDocument();
    expect(screen.queryByText('Step 4 · Night cream')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Night' }));

    expect(screen.getByRole('tab', { name: 'Night' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Step 4 · Night cream')).toBeInTheDocument();
  });

  it('moves between tabs with the arrow keys (one tab stop)', async () => {
    const user = userEvent.setup();
    renderApp('/routine', { withResult: true });

    screen.getByRole('tab', { name: 'Morning' }).focus();
    await user.keyboard('{ArrowRight}');

    const night = screen.getByRole('tab', { name: 'Night' });
    expect(night).toHaveAttribute('aria-selected', 'true');
    expect(night).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Morning' })).toHaveAttribute('tabindex', '-1');
  });

  it('adds single products and the whole routine to the bag', async () => {
    const user = userEvent.setup();
    renderApp('/routine', { withResult: true });

    expect(screen.getByRole('status')).toHaveTextContent('0 of 4 added to your bag');

    await user.click(screen.getByRole('button', { name: 'Add cleanser to bag' }));
    expect(screen.getByRole('button', { name: 'Add cleanser to bag' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('1 of 4 added to your bag');

    await user.click(screen.getByRole('button', { name: 'Add full routine to bag' }));
    expect(screen.getByRole('status')).toHaveTextContent('4 of 4 added to your bag');
    expect(screen.getByRole('button', { name: 'Routine added to bag' })).toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = renderApp('/routine', { withResult: true });
    await expectNoA11yViolations(container);
  });
});
