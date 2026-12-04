import {act, renderHook} from '@testing-library/react-native';
import {AbtMobileClient} from '@atb/modules/mobile-token';
import {useBarcodeInspection} from '../use-barcode-inspection';

jest.mock('@atb/modules/mobile-token', () => ({
  AbtMobileClient: {
    beginInspection: jest.fn(),
    endInspection: jest.fn(),
  },
  CONTEXT_ID: 'main',
}));

jest.mock('@atb/utils/bugsnag-utils', () => ({
  logToBugsnag: jest.fn(),
  errorToMetadata: jest.fn(),
}));

const beginInspection = AbtMobileClient.beginInspection as jest.Mock;
const endInspection = AbtMobileClient.endInspection as jest.Mock;

const render = (isActive: boolean) =>
  renderHook(
    ({active}: {active: boolean}) => useBarcodeInspection(active, false),
    {initialProps: {active: isActive}},
  );

describe('useBarcodeInspection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    beginInspection.mockResolvedValue(undefined);
    endInspection.mockResolvedValue(undefined);
  });

  it('begins the inspection while active, and ends it on unmount', async () => {
    const hook = render(true);
    await act(async () => {});
    expect(beginInspection).toHaveBeenCalledTimes(1);
    expect(hook.result.current).toBe(false);

    hook.unmount();
    expect(endInspection).toHaveBeenCalledTimes(1);
  });

  it('does not begin the inspection while inactive', () => {
    render(false);
    expect(beginInspection).not.toHaveBeenCalled();
  });

  it('reports an error when the inspection cannot begin, and clears it when a later one begins', async () => {
    beginInspection.mockRejectedValueOnce(new Error('not started'));
    const hook = render(true);
    await act(async () => {});
    expect(hook.result.current).toBe(true);

    hook.rerender({active: false});
    hook.rerender({active: true});
    await act(async () => {});
    expect(hook.result.current).toBe(false);
  });

  it('ignores the result of an earlier inspection that settles late', async () => {
    let rejectFirst: (error: Error) => void = () => {};
    beginInspection.mockReturnValueOnce(
      new Promise((_, reject) => (rejectFirst = reject)),
    );
    const hook = render(true);

    // For example the app went to the background and back
    hook.rerender({active: false});
    hook.rerender({active: true});
    await act(async () => {});
    await act(async () => rejectFirst(new Error('ended')));

    expect(hook.result.current).toBe(false);
  });

  it('handles a failing endInspection', async () => {
    endInspection.mockRejectedValue(new Error('logged out'));
    const unhandled = jest.fn();
    process.on('unhandledRejection', unhandled);

    const hook = render(true);
    await act(async () => {});
    hook.unmount();
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });
});
