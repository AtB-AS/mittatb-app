import {Pin} from '@atb/assets/svg/mono-icons/map';
import {
  House,
  Location as LocationMonoIcon,
} from '@atb/assets/svg/mono-icons/places';
import {Location} from '@atb/modules/favorites';
import React from 'react';
import {ThemeIcon} from '@atb/components/theme-icon';
import {getVenueIconTypes} from './utils';
import {View} from 'react-native';
import {StyleSheet} from '@atb/theme';
import {LocationSearchTexts, useTranslation} from '@atb/translations';
import {TransportationIconBox} from '../icon-box';
import {
  TransportMode,
  TransportSubmode,
} from '@atb/api/types/generated/journey_planner_v3_types';

export const LocationIcon = ({
  location,
  multiple,
}: {
  location: Location;
  fill?: string;
  multiple?: boolean;
}) => {
  const styles = useStyles();
  const {t} = useTranslation();
  const unknownA11yLabel = t(
    LocationSearchTexts.locationResults.category.unknown,
  );

  if (location.resultType === 'geolocation') {
    return <ThemeIcon svg={LocationMonoIcon} />;
  }
  switch (location.layer) {
    case 'address':
      if (location.housenumber) {
        return <ThemeIcon svg={House} />;
      }
      return <ThemeIcon svg={Pin} />;
    case 'venue':
      const venueIconTypes = getVenueIconTypes(location.category);

      if (!venueIconTypes.length) {
        return <ThemeIcon svg={Pin} />;
      }

      return multiple ? (
        <View style={styles.multipleIconsContainer}>
          {venueIconTypes.map((it) => (
            <React.Fragment key={it}>
              {mapTypeToIconComponent(it, unknownA11yLabel)}
            </React.Fragment>
          ))}
        </View>
      ) : (
        mapTypeToIconComponent(venueIconTypes[0], unknownA11yLabel)
      );

    default:
      return <ThemeIcon svg={Pin} />;
  }
};

const mapTypeToIconComponent = (
  iconType: ReturnType<typeof getVenueIconTypes>[number],
  unknownA11yLabel: string,
) => {
  switch (iconType) {
    case 'bus':
      return (
        <TransportationIconBox
          mode={TransportMode.Bus}
          subMode={TransportSubmode.LocalBus}
          iconSize="small"
        />
      );
    case 'tram':
      return (
        <TransportationIconBox mode={TransportMode.Tram} iconSize="small" />
      );
    case 'rail':
      return (
        <TransportationIconBox mode={TransportMode.Rail} iconSize="small" />
      );
    case 'metro':
      return (
        <TransportationIconBox mode={TransportMode.Metro} iconSize="small" />
      );
    case 'airport':
      return (
        <TransportationIconBox mode={TransportMode.Air} iconSize="small" />
      );
    case 'boat':
      return (
        <TransportationIconBox mode={TransportMode.Water} iconSize="small" />
      );
    case 'unknown':
    default:
      return <ThemeIcon svg={Pin} accessibilityLabel={unknownA11yLabel} />;
  }
};

const useStyles = StyleSheet.createThemeHook((theme) => ({
  multipleIconsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.small,
  },
}));
