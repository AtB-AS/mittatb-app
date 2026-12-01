import {FlatList} from 'react-native-gesture-handler';
import {ViewStyle} from 'react-native';
import {FilterChip} from '@atb/components/filter-chip';
import React from 'react';
import {StyleSheet} from '@atb/theme';
import {DeparturesTexts, useTranslation} from '@atb/translations';
import {StopPlace, Quay} from '@atb/api/types/departures';
import {Loading} from '@atb/components/loading';
import {useFullWidthStyles} from '@atb/components/screen-layout';

type quayChipData = {
  item: Quay;
};

const StopPlaceAndQuaySelection = ({
  place,
  selectedQuay,
  onPress,
  style,
}: {
  place: StopPlace;
  selectedQuay?: Quay;
  onPress: (selectedQuayId?: string) => void;
  style?: ViewStyle;
}) => {
  const styles = useStyles();
  const fullWidthStyles = useFullWidthStyles();
  const {t} = useTranslation();

  const isMissingQuays = place.quays === undefined;

  return (
    <FlatList
      data={place.quays}
      style={[styles.quayChipContainer, fullWidthStyles.container, style]}
      horizontal={!isMissingQuays}
      showsHorizontalScrollIndicator={false}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[
        styles.quayChipContentContainer,
        fullWidthStyles.content,
      ]}
      ListHeaderComponent={
        <>
          {isMissingQuays ? (
            <Loading size="large" />
          ) : (
            <FilterChip
              onPress={() => onPress()}
              text={t(DeparturesTexts.quayChips.allStops)}
              selected={!selectedQuay}
              accessibilityHint={t(DeparturesTexts.quayChips.a11yAllStopsHint)}
              testID="allStopsSelectionButton"
            />
          )}
        </>
      }
      renderItem={({item}: quayChipData) => (
        <FilterChip
          onPress={() => onPress(item.id)}
          text={getQuayName(item)}
          selected={selectedQuay?.id === item.id}
          accessibilityHint={
            t(DeparturesTexts.quayChips.a11yHint) + getQuayName(item)
          }
          testID="quaySelectionButton"
        />
      )}
    />
  );
};

function getQuayName(quay: Quay): string {
  return quay.publicCode ? quay.name + ' ' + quay.publicCode : quay.name;
}

const useStyles = StyleSheet.createThemeHook((theme) => ({
  quayChipContainer: {
    flexShrink: 0,
    flexGrow: 0,
  },
  quayChipContentContainer: {
    alignItems: 'center',
    gap: theme.spacing.small,
    // On Android, buttons were slighly cut off by the scroll view container
    // when it had no extra vertical space
    marginVertical: 1,
  },
}));

export {StopPlaceAndQuaySelection};
