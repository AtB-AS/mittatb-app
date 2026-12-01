import {MessageInfoBox} from '@atb/components/message-info-box';
import {FullScreenHeader} from '@atb/components/screen-header';
import {TextInputSectionItem} from '@atb/components/sections';
import {FareZone} from '@atb/modules/configuration';
import {SearchLocation} from '@atb/modules/favorites';
import {useGeocoderQuery} from '@atb/modules/geocoder';
import {useGeolocationContext} from '@atb/modules/geolocation';
import {StyleSheet} from '@atb/theme';
import {
  FareZoneSearchTexts,
  FareZonesTexts,
  useTranslation,
} from '@atb/translations';
import {useDebounce} from '@atb/utils/use-debounce';
import {useIsFocused} from '@react-navigation/native';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Keyboard, TextInput as InternalTextInput, View} from 'react-native';
import {ScrollView} from 'react-native-gesture-handler';
import {
  FareZoneResults,
  type FareZoneWithMetadata,
  useFareZoneFromLocation,
} from '@atb/modules/fare-zones-selector';
import {ThemeIcon} from '@atb/components/theme-icon';
import {Location} from '@atb/assets/svg/mono-icons/places';
import {NativeTouchable} from '@atb/components/native-touchable';
import {insets} from '@atb/utils/insets';
import {LocationAndFareZone, VenueResults} from './VenueResults';
import {RootStackScreenProps} from '@atb/stacks-hierarchy';
import {translateErrorType} from '@atb/stacks-hierarchy/utils';
import {
  usePurchaseSelectionBuilder,
  useSelectableFareZones,
} from '@atb/modules/purchase-selection';
import {RequestError, toAxiosErrorKind} from '@atb/api/utils';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Loading} from '@atb/components/loading';
import {useScrollBorder} from '@atb/utils/use-scroll-border';
import {useFullWidthStyles} from '@atb/components/screen-layout';

type Props = RootStackScreenProps<'Root_PurchaseFareZonesSearchByTextScreen'>;

export const Root_PurchaseFareZonesSearchByTextScreen: React.FC<Props> = ({
  navigation,
  route: {
    params: {selection, fromOrTo},
  },
}) => {
  const {t} = useTranslation();
  const styles = useThemeStyles();
  const fullWidthStyles = useFullWidthStyles();
  const selectionBuilder = usePurchaseSelectionBuilder();
  const {bottom} = useSafeAreaInsets();
  const {onScroll, borderStyle} = useScrollBorder();

  const [text, setText] = useState('');
  const debouncedText = useDebounce(text, 200);

  const fareZones = useSelectableFareZones(selection.preassignedFareProduct);
  const getMatchingFareZone = useCallback(
    (location: SearchLocation) =>
      fareZones.find((fareZone) => location.fare_zones?.includes(fareZone.id)),
    [fareZones],
  );

  const onSelectZone = (fareZone: FareZone) => {
    const zone: FareZoneWithMetadata = {...fareZone, resultType: 'zone'};
    navigateToMapScreen(zone);
  };

  const onSelectVenue = (location: SearchLocation) => {
    const fareZone = getMatchingFareZone(location);
    const zone: FareZoneWithMetadata | undefined = fareZone && {
      ...fareZone,
      resultType: 'venue',
      venueName: location.name,
    };
    navigateToMapScreen(zone);
  };

  const navigateToMapScreen = (zone?: FareZoneWithMetadata) => {
    const isApplicableOnSingleZoneOnly =
      selection.preassignedFareProduct.zoneSelectionMode?.includes('single') ||
      selection.fareProductTypeConfig.configuration.zoneSelectionMode.includes(
        'single',
      );

    const builder = selectionBuilder.fromSelection(selection);
    if (zone && (fromOrTo === 'from' || isApplicableOnSingleZoneOnly)) {
      builder.fromZone(zone);
    }
    if (zone && (fromOrTo === 'to' || isApplicableOnSingleZoneOnly)) {
      builder.toZone(zone);
    }
    const {selection: newSelection} = builder.build();

    navigation.popTo('Root_PurchaseFareZonesSearchByMapScreen', {
      selection: newSelection,
    });
  };

  const inputRef = useRef<InternalTextInput>(null);

  const isFocused = useIsFocused();

  // using setTimeout to counteract issue of other elements
  // capturing focus on mount and on press
  const focusInput = () => setTimeout(() => inputRef.current?.focus(), 0);

  useEffect(() => {
    if (isFocused) focusInput();
  }, [isFocused]);

  const {location: geolocation, requestLocationPermission} =
    useGeolocationContext();
  const fareZoneFromLocation = useFareZoneFromLocation(fareZones);
  // Hide the location button when the user's position is outside all
  // selectable fare zones, since pressing it would have no effect.
  const showLocationButton = !geolocation || !!fareZoneFromLocation;

  const selectCurrentFareZoneOrRequest = () => {
    if (geolocation) {
      if (fareZoneFromLocation) {
        navigateToMapScreen({
          ...fareZoneFromLocation,
          resultType: 'geolocation',
        });
      }
    } else {
      requestLocationPermission(false);
    }
  };

  const {
    data: locations,
    isLoading,
    error: queryError,
  } = useGeocoderQuery(debouncedText, geolocation?.coordinates ?? null, true);
  const error = queryError as RequestError | null;

  const errorMessage = error
    ? translateErrorType(toAxiosErrorKind(error.kind), t)
    : undefined;

  const locationsAndFareZones: LocationAndFareZone[] = useMemo(
    () =>
      (locations || [])
        ?.filter((l): l is SearchLocation => l.resultType === 'search')
        ?.map((location) => ({
          location,
          fareZone: getMatchingFareZone(location),
        }))
        .filter(
          (locationAndFareZone): locationAndFareZone is LocationAndFareZone =>
            locationAndFareZone.fareZone != null,
        ),
    [locations, getMatchingFareZone],
  );

  const showFareZones = !debouncedText && !isLoading;
  const showVenueResults = !!locationsAndFareZones.length;
  const showEmptyResultText =
    !locationsAndFareZones.length && !!debouncedText && !isLoading;

  return (
    <View style={styles.container}>
      <FullScreenHeader
        showBorder={false}
        title={t(FareZoneSearchTexts.header.title)}
        leftButton={{type: 'back'}}
      />

      <View
        style={[
          styles.searchInput,
          fullWidthStyles.container,
          fullWidthStyles.content,
          borderStyle,
        ]}
      >
        <TextInputSectionItem
          ref={inputRef}
          radius="top-bottom"
          label={
            fromOrTo === 'from'
              ? t(FareZonesTexts.location.zonePicker.labelFrom)
              : t(FareZonesTexts.location.zonePicker.labelTo)
          }
          value={text}
          onChangeText={setText}
          showClear={Boolean(text?.length)}
          onClear={() => setText('')}
          placeholder={t(FareZoneSearchTexts.searchField.placeholder)}
          autoCorrect={false}
          autoComplete="off"
          testID="searchInput"
          suffixNode={
            showLocationButton && (
              <NativeTouchable
                variant="borderless"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={t(
                  FareZoneSearchTexts.searchField.locationButton.a11yLabel,
                )}
                hitSlop={insets.all(8)}
                onPress={selectCurrentFareZoneOrRequest}
              >
                <ThemeIcon svg={Location} />
              </NativeTouchable>
            )
          }
        />
      </View>

      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={styles.scroll}
        contentContainerStyle={[styles.contentBlock, {paddingBottom: bottom}]}
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={() => Keyboard.dismiss()}
      >
        {errorMessage && (
          <View style={styles.withPadding}>
            <MessageInfoBox type="warning" message={errorMessage} />
          </View>
        )}
        {isLoading && <Loading />}
        {showFareZones && (
          <FareZoneResults fareZones={fareZones} onSelect={onSelectZone} />
        )}
        {showVenueResults && (
          <VenueResults
            locationsAndFareZones={locationsAndFareZones}
            onSelect={onSelectVenue}
          />
        )}
        {showEmptyResultText && (
          <MessageInfoBox
            type="info"
            message={t(FareZoneSearchTexts.messages.emptyResult)}
          />
        )}
      </ScrollView>
    </View>
  );
};

const useThemeStyles = StyleSheet.createThemeHook((theme) => ({
  container: {
    flex: 1,
  },
  favouriteChips: {
    marginLeft: theme.spacing.medium,
  },
  withPadding: {
    padding: theme.spacing.medium,
  },
  searchInput: {
    paddingVertical: theme.spacing.medium,
  },
  contentBlock: {
    marginVertical: theme.spacing.medium,
  },
  scroll: {
    flex: 1,
  },
}));
