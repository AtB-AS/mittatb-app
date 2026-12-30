import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
} from 'react';
import {Snackbar, SnackbarProps} from './Snackbar';
import {useSnackbar} from './use-snackbar';

type GlobalSnackbarState = {
  showSnackbar: (snackbarProps: SnackbarProps, ownerId: string) => void;
  hideSnackbar: (ownerId: string) => void;
};

const GlobalSnackbarContext = createContext<GlobalSnackbarState | undefined>(
  undefined,
);

type Props = {
  children: React.ReactNode;
};

/**
 * Renders one snackbar on top of the whole app. Should be placed inside the
 * providers the snackbar depends on (theme, translations, accessibility), and
 * close to the root so it is shown above all screens.
 */
export const GlobalSnackbarContextProvider = ({children}: Props) => {
  const {snackbarProps, showSnackbar, hideSnackbar} = useSnackbar();
  // Which useGlobalSnackbar instance showed the current snackbar
  const ownerIdRef = useRef<string>(undefined);

  const show = useCallback(
    (props: SnackbarProps, ownerId: string) => {
      ownerIdRef.current = ownerId;
      showSnackbar(props);
    },
    [showSnackbar],
  );

  const hide = useCallback(
    (ownerId: string) => {
      if (ownerIdRef.current !== ownerId) return;
      ownerIdRef.current = undefined;
      hideSnackbar();
    },
    [hideSnackbar],
  );

  const onHideSnackbar = useCallback(() => {
    ownerIdRef.current = undefined;
    hideSnackbar();
  }, [hideSnackbar]);

  const state = useMemo(
    () => ({showSnackbar: show, hideSnackbar: hide}),
    [show, hide],
  );

  return (
    <GlobalSnackbarContext.Provider value={state}>
      {children}
      <Snackbar {...snackbarProps} onHideSnackbar={onHideSnackbar} />
    </GlobalSnackbarContext.Provider>
  );
};

/**
 * Show and hide the app-wide snackbar. `hideSnackbar` only hides the snackbar
 * if it was shown by this hook instance, so one feature can't hide a snackbar
 * shown by another. The snackbar is also hidden when the component using this
 * hook unmounts.
 */
export const useGlobalSnackbar = () => {
  const context = useContext(GlobalSnackbarContext);
  if (context === undefined) {
    throw new Error(
      'useGlobalSnackbar must be used within a GlobalSnackbarContextProvider',
    );
  }
  const {showSnackbar: show, hideSnackbar: hide} = context;
  const ownerId = useId();

  const showSnackbar = useCallback(
    (snackbarProps: SnackbarProps) => show(snackbarProps, ownerId),
    [show, ownerId],
  );
  const hideSnackbar = useCallback(() => hide(ownerId), [hide, ownerId]);

  useEffect(() => hideSnackbar, [hideSnackbar]);

  return {showSnackbar, hideSnackbar};
};
