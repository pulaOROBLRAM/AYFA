import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../test/axe';
import { renderApp } from '../test/render';

describe('Welcome', () => {
  it('keeps the scan locked until the person consents', async () => {
    const user = userEvent.setup();
    renderApp('/');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Get your skin report in 30 seconds',
    );
    expect(screen.getByRole('button', { name: 'Agree to continue' })).toBeDisabled();
    expect(screen.queryByRole('link', { name: /start my skin scan/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /i agree to have my face photo analyzed/i }));

    expect(screen.getByRole('link', { name: /start my skin scan/i })).toHaveAttribute('href', '/scan');
  });

  it('sets a descriptive document title', () => {
    renderApp('/');
    expect(document.title).toBe('Welcome · [App name]');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = renderApp('/');
    await expectNoA11yViolations(container);
  });
});
