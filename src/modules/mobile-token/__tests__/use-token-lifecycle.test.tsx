import React from 'react';
import {act, renderHook, waitFor} from '@testing-library/react-native';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {useTokenLifecycle} from '../use-token-lifecycle';
import {startToken} from '../start-token';

jest.mock('../start-token', () => ({startToken: jest.fn()}));
// utils imports the SDK, which Jest can't load
jest.mock('../utils', () => ({MOBILE_TOKEN_QUERY_KEY: 'mobileToken'}));

const mockStartToken = startToken as jest.Mock;

type Props = {enabled: boolean; userId: string; retryCount: number};

const render = (props: Props) => {
  const queryClient = new QueryClient();
  const wrapper = ({children}: {children: React.ReactNode}) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook((p: Props) => useTokenLifecycle(p), {
    initialProps: props,
    wrapper,
  });
};

/** Makes `startToken` return a promise the test settles itself */
const deferStart = () => {
  const results: ((ok: boolean) => void)[] = [];
  mockStartToken.mockImplementation(
    () => new Promise((resolve) => results.push(resolve)),
  );
  return results;
};

describe('useTokenLifecycle', () => {
  beforeEach(() => jest.clearAllMocks());

  it('starts the SDK when enabled, and is done when it has started', async () => {
    const results = deferStart();
    const hook = render({enabled: true, userId: 'user-a', retryCount: 0});
    expect(mockStartToken).toHaveBeenCalledWith('user-a');
    expect(hook.result.current.lifecycleStatus).toBe('pending');

    await act(async () => results[0](true));
    // react-query notifies the hook in a later batch
    await waitFor(() =>
      expect(hook.result.current.lifecycleStatus).toBe('done'),
    );
    expect(hook.result.current.isStartFailed).toBe(false);
  });

  it('does not start the SDK while disabled', () => {
    deferStart();
    const hook = render({enabled: false, userId: 'user-a', retryCount: 0});

    expect(mockStartToken).not.toHaveBeenCalled();
    expect(hook.result.current.lifecycleStatus).toBe('pending');
  });

  it('stays done when it is briefly disabled for the same user', async () => {
    const results = deferStart();
    const hook = render({enabled: true, userId: 'user-a', retryCount: 0});
    await act(async () => results[0](true));

    // For example while auth fetches a new id token
    hook.rerender({enabled: false, userId: 'user-a', retryCount: 0});
    expect(hook.result.current.lifecycleStatus).toBe('done');

    hook.rerender({enabled: true, userId: 'user-a', retryCount: 0});
    expect(hook.result.current.lifecycleStatus).toBe('done');
    expect(mockStartToken).toHaveBeenCalledTimes(1);
  });

  it('reports a failed start, and starts the SDK again on retry', async () => {
    const results = deferStart();
    const hook = render({enabled: true, userId: 'user-a', retryCount: 0});
    await act(async () => results[0](false));
    await waitFor(() => expect(hook.result.current.isStartFailed).toBe(true));

    hook.rerender({enabled: true, userId: 'user-a', retryCount: 1});
    expect(mockStartToken).toHaveBeenCalledTimes(2);
    expect(hook.result.current.lifecycleStatus).toBe('pending');
    expect(hook.result.current.isStartFailed).toBe(false);
  });

  it('starts the SDK for a new user, for example the anonymous one after logout', async () => {
    const results = deferStart();
    const hook = render({enabled: true, userId: 'user-a', retryCount: 0});
    await act(async () => results[0](true));

    hook.rerender({enabled: true, userId: 'user-b', retryCount: 0});
    expect(mockStartToken).toHaveBeenLastCalledWith('user-b');
    expect(hook.result.current.lifecycleStatus).toBe('pending');
  });
});
