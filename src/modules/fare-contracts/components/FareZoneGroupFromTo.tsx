import {useTranslation} from '@atb/translations';
import type {ContrastColor} from '@atb-as/theme';
import {TravelRightDirection} from '@atb-as/utils';
import {
  getReferenceDataName,
  type FareZoneGroup,
} from '@atb/modules/configuration';
import {FromToBox} from './FromToBox';
import {Size} from '../utils';

type FareZoneGroupFromToProps = {
  fareZoneGroup: FareZoneGroup;
  size: Size;
  backgroundColor: ContrastColor;
};

export const FareZoneGroupFromTo = ({
  fareZoneGroup,
  size,
  backgroundColor,
}: FareZoneGroupFromToProps) => {
  const {language} = useTranslation();

  return (
    <FromToBox
      fromText={getReferenceDataName(fareZoneGroup, language)}
      direction={TravelRightDirection.Both}
      size={size}
      backgroundColor={backgroundColor}
    />
  );
};
