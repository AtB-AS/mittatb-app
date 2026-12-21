import React from 'react';
import {Button} from '@atb/components/button';
import {Loading} from '@atb/components/loading';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {
  MobilityTexts,
  ShmoWarnings,
} from '@atb/translations/screens/subscreens/MobilityTexts';
import {Language, useTranslation} from '@atb/translations';
import {TFunc} from '@leile/lobo-t';
import {ExternalLink} from '@atb/assets/svg/mono-icons/navigation';
import {isErrorResponse} from '@atb/api/utils';
import {isVehicleNotAvailableError} from '../utils';

type AppSwitchActionButtonProps = {
  label: string;
  onPress: () => void;
  isLoading: boolean;
  error: unknown;
};

// Error kinds the mobility service returns when claiming the value code
// (benefit or bonus voucher) failed.
const valueCodeErrorKinds = [
  'BENEFIT_ERROR',
  'BONUS_ERROR',
  'BONUS_UNAVAILABLE',
];

const getAppSwitchErrorMessage = (
  error: unknown,
  t: TFunc<typeof Language>,
) => {
  if (isVehicleNotAvailableError(error)) {
    return t(ShmoWarnings.vehicleUnavailable);
  }
  if (isErrorResponse(error) && valueCodeErrorKinds.includes(error.kind)) {
    return t(MobilityTexts.errorLoadingValueCode.message);
  }
  return t(ShmoWarnings.somethingWentWrong);
};

export const AppSwitchActionButton = ({
  label,
  onPress,
  isLoading,
  error,
}: AppSwitchActionButtonProps) => {
  const {t} = useTranslation();

  if (isLoading) {
    return <Loading />;
  }

  if (error) {
    // A vehicle that is gone stays gone, so retrying can't succeed.
    const canRetry = !isVehicleNotAvailableError(error);
    return (
      <MessageInfoBox
        type="error"
        message={getAppSwitchErrorMessage(error, t)}
        onPressConfig={
          canRetry
            ? {
                action: onPress,
                text: t(MobilityTexts.errorLoadingValueCode.retry),
              }
            : undefined
        }
      />
    );
  }

  return (
    <Button
      surfaceColor="accent"
      expanded={true}
      text={label}
      onPress={onPress}
      mode="primary"
      rightIcon={{svg: ExternalLink}}
      accessibilityRole="link"
    />
  );
};
