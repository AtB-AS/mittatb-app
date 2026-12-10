import {screenReaderPause} from '@atb/components/text';
import {ThemeText} from '@atb/components/text';
import {StyleSheet, useThemeContext} from '@atb/theme';
import {useTranslation} from '@atb/translations';
import {insets} from '@atb/utils/insets';
import React, {useState} from 'react';
import {View} from 'react-native';
import HarborSearchTexts from '@atb/translations/screens/subscreens/HarborSearch';
import {GeoLocation} from '@atb/modules/favorites';
import haversine from 'haversine-distance';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {useGeolocationContext} from '@atb/modules/geolocation';
import {TFunc} from '@leile/lobo-t';
import {StopPlaceFragment} from '@atb/api/types/generated/fragments/stop-places';
import {NativeTouchable} from '@atb/components/native-touchable';
import {StopPlaceFragmentWithIsFree} from '@atb/modules/harbors';
import {TransportationIconBox} from '@atb/components/icon-box';
import {CheckboxWithLabel} from '@atb/components/checkbox';
import {
  TransportMode,
  TransportSubmode,
} from '@atb/api/types/generated/journey_planner_v3_types';

type Props = {
  harbors: StopPlaceFragment[];
  onSelect: (l: StopPlaceFragment) => void;
  searchText?: string;
  fromHarborName?: string;
};

export const HarborResults: React.FC<Props> = ({
  harbors,
  onSelect,
  searchText = '',
  fromHarborName,
}) => {
  const styles = useThemeStyles();
  const {t} = useTranslation();
  const {theme} = useThemeContext();
  const [isAlphabeticalSort, setIsAlphabeticalSort] = useState(false);

  const {location} = useGeolocationContext();
  const currentLocation = location || undefined;

  // Harbors are sorted by distance from the user when location is available,
  // unless the user chooses alphabetical sorting.
  const canSortAlphabetically = !!currentLocation;
  const sortLocation = isAlphabeticalSort ? undefined : currentLocation;

  let harborResults = sortHarbors(harbors, sortLocation);

  if (searchText.length > 1 && harbors) {
    harborResults = harborResults.filter((harbor) =>
      harbor.name.toLowerCase().includes(searchText.toLowerCase()),
    );
  }

  const showEmptyResultText = !harborResults.length && !!searchText;

  return (
    <>
      {canSortAlphabetically && !showEmptyResultText && (
        <CheckboxWithLabel
          label={t(HarborSearchTexts.results.alphabeticalSortCheckbox)}
          checked={isAlphabeticalSort}
          onPress={setIsAlphabeticalSort}
          color={theme.color.background.neutral[1]}
          style={styles.alphabeticalSortCheckbox}
          testID="harborAlphabeticalSortCheckbox"
        />
      )}
      <View accessibilityRole="header" style={styles.subHeader}>
        {showEmptyResultText ? (
          <MessageInfoBox
            type="info"
            message={t(HarborSearchTexts.messages.emptyResult)}
          />
        ) : (
          <ThemeText typography="body__s" type="secondary">
            {getHeading(
              t,
              searchText,
              fromHarborName,
              canSortAlphabetically,
              isAlphabeticalSort,
            )}
          </ThemeText>
        )}
      </View>
      <View>
        {harborResults.map((harbor, index) => (
          <View style={styles.rowContainer} key={harbor.id}>
            <View style={styles.buttonContainer}>
              <NativeTouchable
                variant="block"
                accessible={true}
                accessibilityLabel={
                  t(HarborSearchTexts.results.item.a11yLabel(harbor.name)) +
                  screenReaderPause
                }
                accessibilityHint={t(HarborSearchTexts.results.item.a11yHint)}
                accessibilityRole="button"
                hitSlop={insets.symmetric(8, 1)}
                onPress={() => onSelect(harbor)}
                style={styles.button}
                testID={'harborResult' + index}
              >
                <View style={styles.nameContainer}>
                  <ThemeText typography="body__m__strong">
                    {harbor.name}
                  </ThemeText>
                </View>
                <TransportationIconBox
                  mode={TransportMode.Water}
                  subMode={TransportSubmode.LocalPassengerFerry}
                  iconSize="small"
                />
              </NativeTouchable>
            </View>
          </View>
        ))}
      </View>
    </>
  );
};
// sort by distance or alphabetically
function sortHarbors(
  harbors: StopPlaceFragment[],
  location?: GeoLocation,
): StopPlaceFragmentWithIsFree[] {
  if (location) {
    return harbors
      ?.map((stopPlace) => {
        return {
          ...stopPlace,
          distance: getDistance(stopPlace, location),
        };
      })
      .sort((a, b) => (a.distance || Infinity) - (b.distance || Infinity));
  }
  // Harbor names are Norwegian, so always sort them the Norwegian way (Æ, Ø, Å
  // last), regardless of app language.
  return [...harbors].sort((a, b) =>
    a.name.localeCompare(b.name, 'nb', {sensitivity: 'base'}),
  );
}

function getHeading(
  t: TFunc<any>,
  searchText?: string,
  fromHarborName?: string,
  canSortAlphabetically?: boolean,
  isAlphabeticalSort?: boolean,
) {
  if (searchText?.length && searchText?.length > 1) {
    return t(HarborSearchTexts.results.resultsHeading);
  }
  if (fromHarborName) {
    if (canSortAlphabetically) {
      return isAlphabeticalSort
        ? t(
            HarborSearchTexts.results.arrivalHeadingAlphabetical(
              fromHarborName,
            ),
          )
        : t(HarborSearchTexts.results.arrivalHeadingNearest(fromHarborName));
    }
    return t(HarborSearchTexts.results.arrivalHeading(fromHarborName));
  }
  if (canSortAlphabetically) {
    return isAlphabeticalSort
      ? t(HarborSearchTexts.results.departureHeadingAlphabetical)
      : t(HarborSearchTexts.results.departureHeadingNearest);
  }
  return t(HarborSearchTexts.results.departureHeading);
}

function getDistance(
  stopPlace: {latitude?: number; longitude?: number},
  location: GeoLocation,
) {
  return stopPlace?.latitude && stopPlace?.longitude
    ? haversine(location.coordinates, [stopPlace.longitude, stopPlace.latitude])
    : undefined;
}

const useThemeStyles = StyleSheet.createThemeHook((theme) => ({
  subHeader: {
    padding: theme.spacing.medium,
  },
  alphabeticalSortCheckbox: {
    // Spacing outside the touchable is margin and inside is symmetric padding,
    // so the pressed highlight frames the checkbox evenly.
    marginTop: theme.spacing.small,
    paddingHorizontal: theme.spacing.medium,
    paddingVertical: theme.spacing.small,
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  buttonContainer: {
    padding: theme.spacing.medium,
    flex: 1,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.small,
  },
  nameContainer: {
    flex: 1,
  },
}));
