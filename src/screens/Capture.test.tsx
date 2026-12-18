import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../test/axe';
import { renderApp } from '../test/render';

describe('Capture', () => {
  it('sends people without consent back to the welcome screen', () => {
    renderApp('/scan');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/get your skin report/i);
  });

  it('says the camera is disabled for testing and offers an upload instead', async () => {
    renderApp('/scan', { consent: true });
    expect(await screen.findByRole('alert')).toHaveTextContent(/camera disabled for testing/i);
    expect(screen.getByRole('alert')).toHaveTextContent(/testing purposes only/i);
    expect(screen.getByLabelText(/upload a photo/i)).toBeInTheDocument();
  });

  it('offers a photo upload when the camera is unavailable, then analyzes it', async () => {
    // jsdom has no navigator.mediaDevices, which is the same situation as an unsupported browser.
    const user = userEvent.setup();
    const { container } = renderApp('/scan', { consent: true });

    expect(await screen.findByRole('alert')).toHaveTextContent(/upload a photo/i);
    expect(screen.getByRole('button', { name: 'Take photo' })).toBeDisabled();
    await expectNoA11yViolations(container);

    const file = new File(['(selfie)'], 'selfie.jpg', { type: 'image/jpeg' });
    await user.upload(screen.getByLabelText(/upload a photo/i), file);

    expect(await screen.findByRole('heading', { name: 'Your report is ready' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /see my report/i })).toHaveAttribute('href', '/report');
  });

  it('lets people retake the photo from the done state', async () => {
    const user = userEvent.setup();
    renderApp('/scan', { consent: true });

    await user.upload(
      await screen.findByLabelText(/upload a photo/i),
      new File(['x'], 'selfie.jpg', { type: 'image/jpeg' }),
    );
    await user.click(await screen.findByRole('button', { name: 'Retake photo' }));

    expect(await screen.findByRole('button', { name: 'Take photo' })).toBeInTheDocument();
  });
});
