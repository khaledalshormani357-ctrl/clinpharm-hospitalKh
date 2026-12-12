// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from './ErrorBoundary';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Boom(): never {
  throw new Error('deliberate panel crash');
}

describe('H9 — ErrorBoundary', () => {
  it('a crashing panel shows a fallback and the rest of the app survives', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <div>
        <p>App shell alive</p>
        <ErrorBoundary label="test-panel" lang="en">
          <Boom />
        </ErrorBoundary>
      </div>
    );
    expect(screen.getByText('App shell alive')).toBeTruthy();
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(/failed to display/)).toBeTruthy();
  });

  it('retry re-mounts the subtree without a full reload', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldFail = true;
    function Toggle() {
      if (shouldFail) throw new Error('crash');
      return <p>Recovered panel</p>;
    }
    render(
      <ErrorBoundary label="toggle" lang="en">
        <Toggle />
      </ErrorBoundary>
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    shouldFail = false;
    fireEvent.click(screen.getByText('Retry'));
    expect(screen.getByText('Recovered panel')).toBeTruthy();
  });
});
