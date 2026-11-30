import React, {useState} from 'react';
import {View} from 'react-native';
import {useParamAsState} from '@atb/utils/use-param-as-state';
import type {RootStackScreenProps} from '@atb/stacks-hierarchy';
import {FullScreenView} from '@atb/components/screen-view';
import {StyleSheet} from '@atb/theme';
import {BookingTripSelection} from '@atb/stacks-hierarchy/Root_TripSelectionScreen/components/TripSelection';
import {
  DateSelection,
  DepartureSearchTime,
} from '@atb/components/date-selection';
import {ScreenHeading} from '@atb/components/heading';
import TripSelectionTexts from '@atb/translations/screens/TripSelectionScreen';
import {useTranslation} from '@atb/translations';
import {usePurchaseSelectionBuilder} from '@atb/modules/purchase-selection';
import {useFocusOnLoad} from '@atb/utils/use-focus-on-load';

type Props = RootStackScreenProps<'Root_TripSelectionScreen'>;

export const Root_TripSelectionScreen: React.FC<Props> = ({
  navigation,
  route: {params},
}) => {
  const [selection, setSelection] = useParamAsState(params.selection);
  const [searchTime, setSearchTime] = useState<DepartureSearchTime>(
    selection.travelDate
      ? {
          date: selection.travelDate,
          option: 'departure',
        }
      : {
          date: new Date().toISOString(),
          option: 'now',
        },
  );
  const {t} = useTranslation();
  const styles = useStyles();
  const builder = usePurchaseSelectionBuilder();

  const focusRef = useFocusOnLoad(navigation);

  const screenHeaderTitle =
    selection.stopPlaces?.from && selection.stopPlaces?.to
      ? `${selection.stopPlaces.from.name} - ${selection.stopPlaces.to.name}`
      : undefined;

  return (
    <FullScreenView
      headerProps={{
        title: t(TripSelectionTexts.header),
        leftButton: {type: 'back'},
      }}
      headerContent={
        screenHeaderTitle
          ? (focusRef) => (
              <ScreenHeading ref={focusRef} text={screenHeaderTitle} />
            )
          : undefined
      }
      focusRef={focusRef}
    >
      <View style={styles.header}>
        <DateSelection
          searchTime={searchTime}
          setSearchTime={(searchTime) => {
            setSearchTime(searchTime);
            setSelection(
              (prevSelection) =>
                builder
                  .fromSelection(prevSelection)
                  .date(searchTime.date)
                  .build().selection,
            );
          }}
        />
      </View>
      <View style={styles.content}>
        <BookingTripSelection
          selection={selection}
          onSelect={({booking: _booking, ...tripPattern}) => {
            const {selection: newSelection} = builder
              .fromSelection(selection)
              .legs(tripPattern.legs)
              .build();
            setSelection(newSelection);

            if (selection.isOnBehalfOf) {
              navigation.navigate({
                name: 'Root_ChooseTicketRecipientScreen',
                params: {
                  selection: newSelection,
                  mode: params.mode,
                  tripAnalytics: params.tripAnalytics,
                },
              });
            } else {
              navigation.navigate({
                name: 'Root_PurchaseConfirmationScreen',
                params: {
                  mode: params.mode,
                  selection: newSelection,
                  tripAnalytics: params.tripAnalytics,
                  // Boat single departures are fixed trips, so the selected
                  // departure can be saved like a trip from trip search.
                  tripPattern:
                    selection.fareProductTypeConfig.type === 'boat-single'
                      ? tripPattern
                      : undefined,
                },
                merge: true,
              });
            }
          }}
        />
      </View>
    </FullScreenView>
  );
};

const useStyles = StyleSheet.createThemeHook((theme) => ({
  header: {
    margin: theme.spacing.medium,
  },
  content: {
    paddingTop: theme.spacing.medium,
    paddingHorizontal: theme.spacing.medium,
  },
}));
