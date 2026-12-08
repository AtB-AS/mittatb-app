import {EstimatedCall, Quay} from '@atb/api/types/departures';
import {ExpandLess, ExpandMore} from '@atb/assets/svg/mono-icons/navigation';
import {
  GenericClickableSectionItem,
  GenericSectionItem,
  LinkSectionItem,
  Section,
} from '@atb/components/sections';
import {ThemeText} from '@atb/components/text';
import {ThemeIcon} from '@atb/components/theme-icon';
import {useFavoritesContext} from '@atb/modules/favorites';
import {StyleSheet} from '@atb/theme';
import {DeparturesTexts, useTranslation} from '@atb/translations';
import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {StopPlacesMode} from '@atb/screen-components/nearby-stop-places';
import {
  isSituationValidAtDate,
  SituationSectionItem,
} from '@atb/modules/situations';
import {EstimatedCallList} from './EstimatedCallList';
import {isUpcomingEstimatedCall} from '@atb/departure-list/utils';
import {ONE_SECOND_MS} from '@atb/utils/durations';
import {useNow} from '@atb/utils/use-now';
import {Loading} from '@atb/components/loading';

export type QuaySectionProps = {
  quay: Quay;
  departuresPerQuay?: number;
  data: EstimatedCall[] | null;
  isLoading: boolean;
  didLoadingDataFail: boolean;
  testID?: 'quaySection' | string;
  navigateToQuay?: (arg0: Quay) => void;
  navigateToDetails?: (
    serviceJourneyId: string,
    serviceDate: string,
    fromStopPosition: number,
  ) => void;
  showOnlyFavorites: boolean;
  searchDate?: string | Date;
  showDepartedDepartures: boolean;
  mode: StopPlacesMode;
};

export function QuaySection({
  quay,
  departuresPerQuay,
  data,
  isLoading,
  didLoadingDataFail,
  testID,
  navigateToQuay,
  navigateToDetails,
  showOnlyFavorites,
  searchDate,
  showDepartedDepartures,
  mode,
}: QuaySectionProps): React.JSX.Element {
  const {favoriteDepartures} = useFavoritesContext();
  const [isMinimized, setIsMinimized] = useState(false);
  const styles = useStyles();
  const departures = getDeparturesForQuay(data, quay);
  const {t} = useTranslation();

  const now = useNow(5 * ONE_SECOND_MS);

  const departuresToDisplay = showDepartedDepartures
    ? departures
    : departures.filter((departure) => isUpcomingEstimatedCall(departure, now));

  const navigateToQuayEnabled = !!navigateToQuay;

  // Minimize the quay section when either:
  // - "Show only favorites" is toggled on and the quay has no favorites
  // - the quay has no departures in the selected time window (after loading).
  const hasFavorites = !!favoriteDepartures.find((f) => quay.id === f.quayId);
  const hasNoDepartures = !!data && !isLoading && departures.length === 0;
  const shouldBeMinimized =
    navigateToQuayEnabled &&
    ((!hasFavorites && showOnlyFavorites) || hasNoDepartures);
  useEffect(() => {
    setIsMinimized(shouldBeMinimized);
  }, [shouldBeMinimized]);

  const hasMoreItemsThanDisplayLimit =
    !!departuresPerQuay && departuresToDisplay.length > departuresPerQuay;

  const shouldShowMoreItemsLink =
    navigateToQuayEnabled &&
    !isMinimized &&
    (mode === 'Departure' || mode === 'Map' || hasMoreItemsThanDisplayLimit);

  const situations = quay.situations.filter(isSituationValidAtDate(searchDate));

  return (
    <View testID={testID}>
      <Section style={styles.section}>
        <GenericClickableSectionItem
          onPress={() => {
            setIsMinimized(!isMinimized);
          }}
          accessibilityHint={
            isMinimized
              ? t(DeparturesTexts.quaySection.a11yExpand)
              : t(DeparturesTexts.quaySection.a11yMinimize)
          }
        >
          <View style={styles.stopPlaceHeader} testID={testID + 'HideAction'}>
            <View style={styles.stopPlaceHeaderText}>
              <ThemeText
                typography="body__s__strong"
                type="secondary"
                style={styles.rightMargin}
                testID={testID + 'Name'}
              >
                {quay.publicCode
                  ? quay.name + ' ' + quay.publicCode
                  : quay.name}
              </ThemeText>
              {!!quay.description && (
                <ThemeText
                  style={styles.rightMargin}
                  typography="body__s"
                  type="secondary"
                  testID={testID + 'Description'}
                >
                  {quay.description}
                </ThemeText>
              )}
            </View>
            <ThemeIcon svg={isMinimized ? ExpandMore : ExpandLess} />
          </View>
        </GenericClickableSectionItem>
        {!isMinimized &&
          /*
           This is under its own 'isMinimized' as nesting section items in React
           fragment breaks the section separator.
           */
          situations.map((s) => (
            <SituationSectionItem key={s.id} situation={s} />
          ))}
        {!isMinimized && (
          <EstimatedCallList
            quay={quay}
            departures={departuresToDisplay.slice(0, departuresPerQuay)}
            mode={mode}
            shouldShowMoreItemsLink={shouldShowMoreItemsLink}
            navigateToDetails={navigateToDetails}
            showOnlyFavorites={showOnlyFavorites}
            noDeparturesToShow={!!data && !isLoading}
            now={now}
            testID={testID}
          />
        )}
        {!isMinimized && didLoadingDataFail && !isLoading && (
          <GenericSectionItem>
            <View style={styles.messageBox}>
              <ThemeText typography="body__s" type="secondary">
                {t(DeparturesTexts.message.noData)}
              </ThemeText>
            </View>
          </GenericSectionItem>
        )}
        {isLoading && !isMinimized && (
          <GenericSectionItem>
            <View style={{width: '100%'}}>
              <Loading />
            </View>
          </GenericSectionItem>
        )}
        {shouldShowMoreItemsLink && (
          <LinkSectionItem
            text={t(DeparturesTexts.quaySection.moreDepartures)}
            textType="body__m__strong"
            onPress={() => navigateToQuay(quay)}
            accessibility={{
              accessibilityHint: t(DeparturesTexts.quaySection.a11yToQuayHint),
            }}
            testID={testID + 'More'}
          />
        )}
      </Section>
    </View>
  );
}

function getDeparturesForQuay(
  departures: EstimatedCall[] | null,
  quay: Quay,
): EstimatedCall[] {
  if (!departures) return [];
  return departures.filter(
    (departure) => departure && departure.quay?.id === quay.id,
  );
}

const useStyles = StyleSheet.createThemeHook((theme) => ({
  section: {
    marginHorizontal: theme.spacing.medium,
    marginVertical: theme.spacing.medium,
  },
  stopPlaceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stopPlaceHeaderText: {
    flexDirection: 'row',
    flex: 1,
    flexWrap: 'wrap',
  },
  rightMargin: {
    marginRight: theme.spacing.medium,
  },
  messageBox: {
    width: '100%',
    alignItems: 'center',
  },
}));
