import React, {useEffect, useState} from 'react';
import {Linking, View} from 'react-native';
import {FullScreenView} from '@atb/components/screen-view';
import {ScreenHeading} from '@atb/components/heading';
import {ThemeText} from '@atb/components/text';
import {Button} from '@atb/components/button';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {StyleSheet, Theme} from '@atb/theme';
import {FeideConnectionTexts, useTranslation} from '@atb/translations';
import {useFocusOnLoad} from '@atb/utils/use-focus-on-load';
import {FEIDE_CALLBACK_URL} from '@atb/api/identity';
import {closeInAppBrowseriOS} from '@atb/modules/in-app-browser';
import {storage} from '@atb/modules/storage';
import {
  useClaimSchoolTransportMutation,
  useConnectFeideMutation,
  useGetFeideConnectionQuery,
  useGetSchoolTransportQuery,
  useInitFeideConnectMutation,
} from '@atb/modules/feide';
import {formatToShortDateWithFullYear} from '@atb/utils/date';
import {ProfileScreenProps} from './navigation-types';

type Props = ProfileScreenProps<'Profile_FeideConnectionScreen'>;

export const Profile_FeideConnectionScreen = ({navigation}: Props) => {
  const style = useStyle();
  const {t} = useTranslation();
  const focusRef = useFocusOnLoad(navigation);

  const [localError, setLocalError] = useState(false);

  const {mutateAsync: initFeideConnect, isPending: isInitting} =
    useInitFeideConnectMutation();

  const {
    mutate: connectFeide,
    isPending: isConnecting,
    error: connectError,
  } = useConnectFeideMutation();

  const {data: connection} = useGetFeideConnectionQuery();
  const isConnected = !!connection?.connected;

  const isAlreadyConnectedError = connectError?.http?.code === 409;
  const hasError = localError || !!connectError;

  useEffect(() => {
    const handleUrl = async ({url}: {url: string}) => {
      if (url.includes(FEIDE_CALLBACK_URL)) {
        closeInAppBrowseriOS();
        const parsed = new URL(url);
        const code = parsed.searchParams.get('code');
        const state = parsed.searchParams.get('state');
        const initialState = await storage.get('feide_state');

        if (code && state && state === initialState) {
          const codeVerifier = await storage.get('feide_code_verifier');
          const nonce = await storage.get('feide_nonce');
          if (codeVerifier && nonce) {
            setLocalError(false);
            connectFeide({authorizationCode: code, codeVerifier, nonce});
          } else {
            setLocalError(true);
          }
          await storage.set('feide_state', '');
          await storage.set('feide_nonce', '');
          await storage.set('feide_code_verifier', '');
        } else if (parsed.searchParams.get('error')) {
          setLocalError(true);
        }
      }
    };

    const subscription = Linking.addEventListener('url', handleUrl);
    return () => subscription.remove();
  }, [connectFeide]);

  return (
    <FullScreenView
      focusRef={focusRef}
      headerProps={{
        title: t(FeideConnectionTexts.header.title),
        leftButton: {type: 'back'},
      }}
      headerContent={(focusRef) => (
        <ScreenHeading
          ref={focusRef}
          text={t(FeideConnectionTexts.header.title)}
        />
      )}
    >
      <View style={style.container}>
        <ThemeText>{t(FeideConnectionTexts.description)}</ThemeText>

        {isConnected && (
          <MessageInfoBox
            type="valid"
            title={t(FeideConnectionTexts.connected.title)}
            message={t(FeideConnectionTexts.connected.message)}
          />
        )}

        {isConnected && (
          <SchoolTransportSection
            onContactCustomerService={() =>
              navigation.navigate('Profile_HelpAndContactScreen')
            }
          />
        )}

        {hasError &&
          (isAlreadyConnectedError ? (
            <MessageInfoBox
              type="error"
              title={t(FeideConnectionTexts.alreadyConnectedError.title)}
              message={t(FeideConnectionTexts.alreadyConnectedError.message)}
              onPressConfig={{
                action: () =>
                  navigation.navigate('Profile_HelpAndContactScreen'),
                text: t(FeideConnectionTexts.alreadyConnectedError.contactLink),
              }}
            />
          ) : (
            <MessageInfoBox
              type="error"
              message={t(FeideConnectionTexts.error)}
            />
          ))}

        <Button
          surfaceColor="accent"
          onPress={() => {
            setLocalError(false);
            initFeideConnect();
          }}
          text={t(FeideConnectionTexts.connectButton)}
          expanded={true}
          loading={isInitting || isConnecting}
          disabled={isInitting || isConnecting}
          testID="connectFeideButton"
        />
      </View>
    </FullScreenView>
  );
};

const SchoolTransportSection = ({
  onContactCustomerService,
}: {
  onContactCustomerService: () => void;
}) => {
  const {t, language} = useTranslation();
  const {
    data: schoolTransport,
    isError: isLoadError,
    refetch,
  } = useGetSchoolTransportQuery({enabled: true});
  const {
    mutate: claim,
    isPending: isClaiming,
    isError: isClaimError,
  } = useClaimSchoolTransportMutation();

  const status = schoolTransport?.status;

  if (isLoadError && !schoolTransport) {
    return (
      <MessageInfoBox
        type="error"
        message={t(FeideConnectionTexts.schoolTransport.loadError)}
        onPressConfig={{
          action: () => refetch(),
          text: t(FeideConnectionTexts.schoolTransport.retryButton),
        }}
      />
    );
  }

  // A claim that fails at the HTTP level is shown the same way as `failed`:
  // the same button resumes it.
  if (status === 'failed' || (status === 'available' && isClaimError)) {
    return (
      <>
        <MessageInfoBox
          type="error"
          message={t(FeideConnectionTexts.schoolTransport.failed)}
        />
        <Button
          surfaceColor="accent"
          onPress={() => claim()}
          text={t(FeideConnectionTexts.schoolTransport.retryButton)}
          expanded={true}
          loading={isClaiming}
          disabled={isClaiming}
          testID="retryClaimSchoolTransportButton"
        />
      </>
    );
  }

  switch (status) {
    case 'available':
      return (
        <>
          <MessageInfoBox
            type="info"
            title={t(FeideConnectionTexts.schoolTransport.available.title)}
            message={[
              ...(schoolTransport?.rights ?? []).map(
                (right) =>
                  `${right.schoolName}, ${formatToShortDateWithFullYear(
                    right.validFrom,
                    language,
                  )}–${formatToShortDateWithFullYear(right.validTo, language)}`,
              ),
              t(FeideConnectionTexts.schoolTransport.available.message),
            ].join('\n')}
          />
          <Button
            surfaceColor="accent"
            onPress={() => claim()}
            text={t(FeideConnectionTexts.schoolTransport.available.claimButton)}
            expanded={true}
            loading={isClaiming}
            disabled={isClaiming}
            testID="claimSchoolTransportButton"
          />
        </>
      );
    case 'done':
      return (
        <MessageInfoBox
          type="valid"
          title={t(FeideConnectionTexts.schoolTransport.done.title)}
          message={t(FeideConnectionTexts.schoolTransport.done.message)}
        />
      );
    case 'in_progress':
      return (
        <MessageInfoBox
          type="info"
          message={t(FeideConnectionTexts.schoolTransport.inProgress)}
        />
      );
    case 'conflict':
      return (
        <MessageInfoBox
          type="warning"
          message={t(FeideConnectionTexts.schoolTransport.conflict)}
          onPressConfig={{
            action: onContactCustomerService,
            text: t(FeideConnectionTexts.alreadyConnectedError.contactLink),
          }}
        />
      );
    default:
      return null;
  }
};

const useStyle = StyleSheet.createThemeHook((theme: Theme) => ({
  container: {
    margin: theme.spacing.medium,
    rowGap: theme.spacing.medium,
  },
}));
