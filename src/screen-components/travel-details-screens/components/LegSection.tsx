import {Leg, Place, Quay} from '@atb/api/types/trips';
import {
  AccessibleText,
  screenReaderPause,
  ThemeText,
} from '@atb/components/text';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {MessageInfoText} from '@atb/components/message-info-text';
import {ThemeIcon} from '@atb/components/theme-icon';
import {TransportationIconBox} from '@atb/components/icon-box';
import {ServiceJourneyDeparture} from '../types';
import {SituationMessageBox} from '@atb/modules/situations';
import {StyleSheet, useThemeContext} from '@atb/theme';
import {
  dictionary,
  type TranslateFunction,
  TripDetailsTexts,
  useTranslation,
} from '@atb/translations';
import {
  arrivalRoundingMethod,
  formatToClock,
  secondsToDuration,
  secondsToDurationShort,
} from '@atb/utils/date';
import {
  getQuayName,
  getTranslatedModeName,
} from '@atb/utils/transportation-names';
import {useTransportColor} from '@atb/utils/use-transport-color';
import React, {useState} from 'react';
import {View} from 'react-native';
import {openUrl} from '@atb/utils/open-url';
import {useHumanizeDistance} from '@atb/utils/location';
import {isDefined} from '@atb/utils/presence';
import {
  filterNotices,
  getLineDestinationName,
  getLineName,
  getNoticesForFromEstimatedCall,
  getNoticesForRoute,
  getNoticesForToEstimatedCall,
  getPublicCodeFromLeg,
  isLineFlexibleTransport,
  getBookingStatus,
  significantWalkTime,
} from '../utils';
import {Time} from './Time';
import {TripLegDecoration} from './TripLegDecoration';
import {NEW_TRIP_DIMENSIONS, TripRow} from './TripRow';
import {BookingInfoBox} from './BookingInfoBox';

import {WaitDetails, WaitSection} from './WaitSection';
import {Realtime as RealtimeDark} from '@atb/assets/svg/color/icons/status/dark';
import {Realtime as RealtimeLight} from '@atb/assets/svg/color/icons/status/light';
import {TripProps} from './Trip';
import {Button} from '@atb/components/button';
import {Map} from '@atb/assets/svg/mono-icons/map';
import {useFontScale} from '@atb/utils/use-font-scale';
import {useRealtimeText} from '../use-realtime-text';
import {useNow} from '@atb/utils/use-now';
import {useRemoteConfigContext} from '@atb/modules/remote-config';
import {BookingOptions} from './BookingOptions';
import {FlexibleTransportBookingDetailsSheet} from './FlexibleTransportBookingDetailsSheet';
import {
  Mode,
  TransportSubmode,
} from '@atb/api/types/generated/journey_planner_v3_types';
import {
  ExternalLink,
  ExpandLess,
  ExpandMore,
} from '@atb/assets/svg/mono-icons/navigation';
import {animateNextChange} from '@atb/utils/animation';
import {AUTHORITY} from '@env';
import {AuthorityFragment} from '@atb/api/types/generated/fragments/authority';
import {BottomSheetModalMethods} from '@atb/components/bottom-sheet';
import {CancelledDepartureMessage} from './CancelledDepartureMessage';
import {WalkFill} from '@atb/assets/svg/mono-icons/transportation';
import {InterchangeSection} from './InterchangeSection';
import {TransferInfoRow} from './TransferInfoRow';

type LegSectionProps = {
  isLast?: boolean;
  wait?: WaitDetails;
  isFirst?: boolean;
  step?: number;
  leg: Leg;
  /**
   * Next *displayed* departure, for `arrivalRoundingMethod`. A walk leg shows
   * no departure row, so it is not it.
   */
  nextLegStartTime?: string;
  testID?: string;
  /** Opens the trip map following this leg's live vehicle. */
  onPressFollowVehicle?: () => void;
  onPressDeparture: TripProps['onPressDeparture'];
  onPressQuay: TripProps['onPressQuay'];
};

export const LegSection: React.FC<LegSectionProps> = ({
  isLast,
  isFirst,
  wait,
  step,
  leg,
  nextLegStartTime,
  testID,
  onPressFollowVehicle,
  onPressDeparture,
  onPressQuay,
}) => {
  const {t, language} = useTranslation();
  const style = useSectionStyles();
  const fontScale = useFontScale();
  const {themeName} = useThemeContext();
  const onCloseFocusRef = React.useRef(null);
  const bottomSheetModalRef = React.useRef<BottomSheetModalMethods | null>(
    null,
  );

  const isWalkSection = leg.mode === Mode.Foot;
  const isBikeSection = leg.mode === Mode.Bicycle;
  const isFlexible = isLineFlexibleTransport(leg.line);
  const timesAreApproximations = isFlexible;
  const legColor = useTransportColor(
    leg.mode,
    leg.line?.transportSubmode,
    isFlexible,
  ).background;

  const showFrom = !isWalkSection || !!(isFirst && isWalkSection);
  const showTo = !isWalkSection || !!(isLast && isWalkSection);

  const {startTimes, endTimes} = mapLegToTimeValues(leg);

  const fromEstimatedCallNotices = getNoticesForFromEstimatedCall(leg);
  const routeNotices = getNoticesForRoute(leg);
  const toEstimatedCallNotices = getNoticesForToEstimatedCall(leg);

  const hasFromEstimatedCallInfo =
    !!leg.fromEstimatedCall?.requestStop || fromEstimatedCallNotices.length > 0;
  const hasToEstimatedCallInfo =
    !!leg.toEstimatedCall?.requestStop || toEstimatedCallNotices.length > 0;

  const realtimeText = useRealtimeText(leg.serviceJourneyEstimatedCalls);

  const publicCode = getPublicCodeFromLeg(leg);

  const now = useNow(30000);
  const {flex_booking_number_of_days_available} = useRemoteConfigContext();
  const bookingStatus = getBookingStatus(
    leg.bookingArrangements,
    leg.aimedStartTime,
    now,
    flex_booking_number_of_days_available,
  );

  const atbAuthorityId = 'ATB:Authority:2';
  const shouldShowButtonForOpeningFlexBottomSheet =
    isLineFlexibleTransport(leg.line) && leg.authority?.id === atbAuthorityId;

  function openBookingDetails() {
    bottomSheetModalRef.current?.present();
  }

  const showQuayDescription =
    !!leg.fromPlace.quay?.description && !isWalkSection && !isBikeSection;

  const hasIntermediateStops = leg.intermediateEstimatedCalls.length > 0;
  const walkBikeRounding = isFirst ? 'floor' : 'ceil';
  const walkA11yLabel = useWalkA11yLabel(leg, walkBikeRounding);
  const bikeA11yLabel = useBikeA11yLabel(leg, walkBikeRounding);
  const isWalkOrBike = isWalkSection || isBikeSection;

  const arrivalRounding = arrivalRoundingMethod(
    leg.expectedEndTime,
    nextLegStartTime,
  );

  const warningCount =
    leg.situations.length +
    (leg.transportSubmode === TransportSubmode.RailReplacementBus ? 1 : 0);
  const errorCount = leg.fromEstimatedCall?.cancellation ? 1 : 0;
  const noticeCount =
    fromEstimatedCallNotices.length +
    routeNotices.length +
    toEstimatedCallNotices.length;

  const transportA11yLabel = (() => {
    const parts: string[] = [
      t(
        TripDetailsTexts.trip.leg.transport.a11yLabel.base(
          formatToClock(leg.expectedStartTime, language, 'floor'),
          t(getTranslatedModeName(leg.mode, leg.line?.transportSubmode)),
          getLineName(t, leg),
          getPlaceName(leg.fromPlace),
          getPlaceName(leg.toPlace),
        ),
      ),
    ];

    if (hasIntermediateStops) {
      parts.push(
        t(
          TripDetailsTexts.trip.leg.transport.a11yLabel.intermediateStops(
            leg.intermediateEstimatedCalls.length,
          ),
        ),
      );
    }

    parts.push(
      t(
        TripDetailsTexts.trip.leg.transport.a11yLabel.arrival(
          getPlaceName(leg.toPlace),
          formatToClock(leg.expectedEndTime, language, arrivalRounding),
        ),
      ),
    );

    if (noticeCount > 0) {
      parts.push(
        t(TripDetailsTexts.trip.leg.transport.a11yLabel.notices(noticeCount)),
      );
    }
    if (warningCount > 0) {
      parts.push(
        t(TripDetailsTexts.trip.leg.transport.a11yLabel.warnings(warningCount)),
      );
    }
    if (errorCount > 0) {
      parts.push(
        t(TripDetailsTexts.trip.leg.transport.a11yLabel.errors(errorCount)),
      );
    }

    return parts.join('. ') + '.';
  })();

  const fromRowAbsorbsLegA11y = isWalkOrBike && showFrom;

  const sectionOutput = (
    <>
      <InterchangeSection leg={leg} />
      <View style={style.legSection} testID={testID}>
        {!!step && leg.mode && (
          <AccessibleText
            style={style.a11yHelper}
            prefix={t(
              TripDetailsTexts.trip.leg.a11yHelper(
                step,
                t(getTranslatedModeName(leg.mode)),
              ),
            )}
          />
        )}
        {/*
          Android flattens layout-only views and re-parents their children.
          Positions stay correct, but a11y traversal follows native child index,
          so re-parented rows can end up in the wrong reading order.
          Without collapsableChildren the decoration and TripRow wrappers are
          dropped and their content is appended straight onto this container;
          without collapsable the container itself is dropped and everything
          lands in the section above. Both scramble the focus order.
        */}
        <View
          style={style.legPath}
          collapsable={false}
          collapsableChildren={false}
        >
          <TripLegDecoration
            dimensionOverrides={NEW_TRIP_DIMENSIONS}
            color={legColor}
            hasStart={showFrom}
            hasEnd={showTo}
          />
          {showFrom && (
            <TripRow
              dimensionOverrides={NEW_TRIP_DIMENSIONS}
              alignChildren="flex-start"
              accessibilityLabel={
                fromRowAbsorbsLegA11y
                  ? isWalkSection
                    ? walkA11yLabel
                    : bikeA11yLabel
                  : transportA11yLabel
              }
              accessibilityHint={
                isWalkOrBike
                  ? undefined
                  : t(
                      TripDetailsTexts.trip.leg.transport.a11yLabel.hint(
                        getPlaceName(leg.fromPlace),
                      ),
                    )
              }
              rowLabel={
                <Time
                  timeValues={startTimes}
                  roundingMethod="floor"
                  timeIsApproximation={timesAreApproximations}
                />
              }
              onPress={
                leg.fromPlace.quay
                  ? () => handleQuayPress(leg.fromPlace.quay)
                  : undefined
              }
              testID={`${testID}FromPlace`}
            >
              <ThemeText
                typography="body__m__strong"
                testID={`${testID}FromPlaceName`}
              >
                {getPlaceName(leg.fromPlace)}
              </ThemeText>
              {showQuayDescription && (
                <ThemeText
                  testID={`${testID}FromPlaceQuayDescription`}
                  typography="body__s"
                  type="secondary"
                >
                  {leg.fromPlace.quay?.description}
                </ThemeText>
              )}
            </TripRow>
          )}
          {hasFromEstimatedCallInfo && (
            <View style={style.estimatedCallInfoContainer}>
              {fromEstimatedCallNotices.map((notice) => (
                <TripRow
                  dimensionOverrides={NEW_TRIP_DIMENSIONS}
                  key={notice.id}
                  accessible={false}
                  style={style.notice}
                >
                  <MessageInfoText type="info" message={notice.text} />
                </TripRow>
              ))}
              {leg.fromEstimatedCall?.requestStop && (
                <TripRow
                  dimensionOverrides={NEW_TRIP_DIMENSIONS}
                  accessible={false}
                  style={style.notice}
                >
                  <MessageInfoText
                    type="info"
                    message={t(TripDetailsTexts.messages.requestStopBoarding)}
                  />
                </TripRow>
              )}
            </View>
          )}
          {isWalkSection ? (
            <View
              accessibilityElementsHidden={fromRowAbsorbsLegA11y}
              importantForAccessibility={
                fromRowAbsorbsLegA11y ? 'no-hide-descendants' : 'auto'
              }
            >
              <WalkSection leg={leg} timeRounding={walkBikeRounding} />
            </View>
          ) : isBikeSection ? (
            <View
              accessibilityElementsHidden={fromRowAbsorbsLegA11y}
              importantForAccessibility={
                fromRowAbsorbsLegA11y ? 'no-hide-descendants' : 'auto'
              }
            >
              <BikeSection leg={leg} timeRounding={walkBikeRounding} />
            </View>
          ) : (
            <TripRow
              dimensionOverrides={NEW_TRIP_DIMENSIONS}
              testID={`${testID}Mode`}
              accessibilityLabel={
                t(
                  TripDetailsTexts.trip.leg.transport.lineA11yLabel(
                    t(
                      getTranslatedModeName(
                        leg.mode,
                        leg.line?.transportSubmode,
                      ),
                    ),
                    getLineName(t, leg),
                  ),
                ) +
                (isFlexible
                  ? screenReaderPause +
                    t(TripDetailsTexts.flexibleTransport.onDemandTransportLabel)
                  : '') +
                (realtimeText ? screenReaderPause + realtimeText : '')
              }
              accessibilityHint={
                hasIntermediateStops
                  ? t(TripDetailsTexts.trip.leg.transport.a11yHint)
                  : undefined
              }
              onPress={
                hasIntermediateStops
                  ? () => handleDeparturePress(leg)
                  : undefined
              }
            >
              {leg.transportSubmode === TransportSubmode.NightBus && (
                <ThemeText
                  type="secondary"
                  typography="body__s"
                  style={style.secondaryTransportLabel}
                >
                  {t(
                    getTranslatedModeName(leg.mode, leg.line?.transportSubmode),
                  )}
                </ThemeText>
              )}
              <View style={style.transportLine}>
                <TransportationIconBox
                  mode={leg.mode}
                  subMode={leg.line?.transportSubmode}
                  isFlexible={isFlexible}
                  lineNumber={publicCode}
                  spacious
                  rounded
                />
                <ThemeText>{getLineDestinationName(t, leg)}</ThemeText>
              </View>
              {isFlexible && (
                <ThemeText
                  type="secondary"
                  typography="body__s"
                  style={style.onDemandTransportLabel}
                >
                  {t(TripDetailsTexts.flexibleTransport.onDemandTransportLabel)}
                </ThemeText>
              )}
            </TripRow>
          )}
          {leg.fromEstimatedCall?.cancellation && (
            <TripRow dimensionOverrides={NEW_TRIP_DIMENSIONS}>
              <CancelledDepartureMessage />
            </TripRow>
          )}
          {leg.situations.map((situation) => (
            <TripRow
              dimensionOverrides={NEW_TRIP_DIMENSIONS}
              key={situation.id}
              accessible={false}
            >
              <SituationMessageBox situation={situation} />
            </TripRow>
          ))}
          {routeNotices.map((notice) => (
            <TripRow
              dimensionOverrides={NEW_TRIP_DIMENSIONS}
              key={notice.id}
              accessible={false}
              style={style.notice}
            >
              <MessageInfoText type="info" message={notice.text} />
            </TripRow>
          ))}
          {bookingStatus !== 'none' && (
            <TripRow
              dimensionOverrides={NEW_TRIP_DIMENSIONS}
              accessible={false}
            >
              <BookingInfoBox
                bookingArrangements={leg.bookingArrangements}
                aimedStartTime={leg.aimedStartTime}
                now={now}
                focusRef={onCloseFocusRef}
                onPressConfig={
                  shouldShowButtonForOpeningFlexBottomSheet
                    ? {
                        text: t(
                          TripDetailsTexts.flexibleTransport.needsBookingWhatIsThis(
                            publicCode,
                          ),
                        ),
                        action: openBookingDetails,
                      }
                    : undefined
                }
              />
            </TripRow>
          )}
          {bookingStatus === 'bookable' && (
            <View style={style.flexBookingOptions}>
              <TripRow
                dimensionOverrides={NEW_TRIP_DIMENSIONS}
                accessible={false}
              >
                <BookingOptions bookingArrangements={leg.bookingArrangements} />
              </TripRow>
            </View>
          )}

          {leg.transportSubmode === TransportSubmode.RailReplacementBus && (
            <TripRow dimensionOverrides={NEW_TRIP_DIMENSIONS}>
              <MessageInfoBox
                type="warning"
                message={t(
                  TripDetailsTexts.messages.departureIsRailReplacementBus,
                )}
              />
            </TripRow>
          )}
          {leg.authority && <AuthorityRow {...leg.authority} />}
          {(realtimeText || onPressFollowVehicle) && (
            <TripRow dimensionOverrides={NEW_TRIP_DIMENSIONS}>
              <View style={style.realtime}>
                {realtimeText && (
                  <View
                    style={[
                      style.realtimeTextContainer,
                      fontScale >= 1.3 && style.realtimeTextContainerFullWidth,
                    ]}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  >
                    <ThemeIcon
                      svg={themeName == 'dark' ? RealtimeDark : RealtimeLight}
                      size="xSmall"
                      style={style.realtimeIcon}
                    />
                    <ThemeText
                      style={style.realtimeText}
                      typography="body__s"
                      type="secondary"
                    >
                      {realtimeText}
                    </ThemeText>
                  </View>
                )}
                {onPressFollowVehicle && (
                  <Button
                    surfaceColor="accent"
                    mode="secondary"
                    type="small"
                    expanded={false}
                    leftIcon={{svg: Map}}
                    text={t(
                      TripDetailsTexts.trip.leg.live(
                        t(
                          getTranslatedModeName(
                            leg.mode,
                            leg.line?.transportSubmode,
                          ),
                        ),
                      ),
                    )}
                    onPress={onPressFollowVehicle}
                    style={style.followVehicleButton}
                  />
                )}
              </View>
            </TripRow>
          )}
          {hasIntermediateStops && (
            <IntermediateInfo
              leg={leg}
              testID={testID}
              onPressQuay={onPressQuay}
            />
          )}
          {showTo && (
            <TripRow
              dimensionOverrides={NEW_TRIP_DIMENSIONS}
              alignChildren="flex-end"
              accessibilityLabel={t(
                TripDetailsTexts.trip.leg.end.a11yLabel(
                  getPlaceName(leg.toPlace),
                  formatToClock(
                    endTimes.expectedTime ?? endTimes.aimedTime,
                    language,
                    arrivalRounding,
                  ),
                ),
              )}
              accessibilityHint={
                isWalkOrBike
                  ? undefined
                  : t(
                      TripDetailsTexts.trip.leg.transport.a11yLabel.hint(
                        getPlaceName(leg.toPlace),
                      ),
                    )
              }
              rowLabel={
                <Time
                  timeValues={endTimes}
                  roundingMethod={arrivalRounding}
                  timeIsApproximation={timesAreApproximations}
                />
              }
              onPress={
                leg.toPlace.quay
                  ? () => handleQuayPress(leg.toPlace.quay)
                  : undefined
              }
              testID={`${testID}ToPlace`}
            >
              <ThemeText
                typography="body__m__strong"
                testID={`${testID}ToPlaceName`}
              >
                {getPlaceName(leg.toPlace)}
              </ThemeText>
            </TripRow>
          )}
        </View>
        {hasToEstimatedCallInfo && (
          <View style={style.estimatedCallInfoContainer}>
            {toEstimatedCallNotices.map((notice) => (
              <TripRow
                dimensionOverrides={NEW_TRIP_DIMENSIONS}
                key={notice.id}
                accessible={false}
                style={style.notice}
              >
                <MessageInfoText type="info" message={notice.text} />
              </TripRow>
            ))}
            {leg.toEstimatedCall?.requestStop && (
              <TripRow
                dimensionOverrides={NEW_TRIP_DIMENSIONS}
                accessible={false}
                style={style.notice}
              >
                <MessageInfoText
                  type="info"
                  message={t(TripDetailsTexts.messages.requestStopAlighting)}
                />
              </TripRow>
            )}
          </View>
        )}
      </View>
      <FlexibleTransportBookingDetailsSheet
        leg={leg}
        bottomSheetModalRef={bottomSheetModalRef}
        onCloseFocusRef={onCloseFocusRef}
      />
    </>
  );
  return (
    <>
      {sectionOutput}
      {wait && <WaitSection {...wait} />}
    </>
  );

  function handleDeparturePress(pressedLeg: Leg) {
    if (pressedLeg.serviceJourney?.id) {
      const departureData: ServiceJourneyDeparture = {
        serviceJourneyId: pressedLeg.serviceJourney.id,
        serviceDate: pressedLeg.intermediateEstimatedCalls[0]?.date,
        fromStopPosition:
          pressedLeg.fromEstimatedCall?.stopPositionInPattern || 0,
        toStopPosition: pressedLeg.toEstimatedCall?.stopPositionInPattern,
      };
      onPressDeparture([departureData], 0);
    }
  }

  async function handleQuayPress(quay: Quay | undefined) {
    const stopPlace = quay?.stopPlace;
    if (!stopPlace) return;

    onPressQuay(stopPlace, quay.id);
  }
};

const IntermediateInfo = ({
  leg,
  testID,
  onPressQuay,
}: {
  leg: Leg;
  testID?: string;
  onPressQuay: TripProps['onPressQuay'];
}) => {
  const {t, language} = useTranslation();
  const style = useSectionStyles();
  const [expanded, setExpanded] = useState(false);
  const legColor = useTransportColor(
    leg.mode,
    leg.line?.transportSubmode,
  ).background;

  const numberOfIntermediateCalls = leg.intermediateEstimatedCalls.length;

  const toggleExpanded = () => {
    animateNextChange();
    setExpanded(!expanded);
  };

  const handleQuayPress = (
    quay: Leg['intermediateEstimatedCalls'][number]['quay'],
  ) => {
    const stopPlace = quay.stopPlace;
    if (!stopPlace) return;
    onPressQuay(stopPlace, quay.id);
  };

  return (
    <>
      <TripRow
        dimensionOverrides={NEW_TRIP_DIMENSIONS}
        testID={`${testID}IntermediateStops`}
        accessible={false}
      >
        <Button
          surfaceColor="accent"
          type="small"
          expanded={false}
          mode="secondary"
          rightIcon={{svg: expanded ? ExpandLess : ExpandMore}}
          text={t(
            TripDetailsTexts.trip.leg.intermediateStops.label(
              numberOfIntermediateCalls,
              secondsToDurationShort(leg.duration, language),
            ),
          )}
          onPress={toggleExpanded}
          accessibilityLabel={
            t(
              TripDetailsTexts.trip.leg.intermediateStops.a11yLabel(
                numberOfIntermediateCalls,
                secondsToDuration(leg.duration, language),
              ),
            ) + screenReaderPause
          }
          accessibilityHint={t(
            TripDetailsTexts.trip.leg.intermediateStops.a11yHint(expanded),
          )}
          accessibilityState={{expanded}}
        />
      </TripRow>
      {expanded &&
        leg.intermediateEstimatedCalls.map((call) => {
          const intermediateInfoTexts = getIntermediateInfoTexts(call, t);
          return (
            <View
              key={call.stopPositionInPattern}
              style={style.intermediateStop}
            >
              <TripLegDecoration
                dimensionOverrides={NEW_TRIP_DIMENSIONS}
                color={legColor}
                hasCenter
              />
              <TripRow
                dimensionOverrides={NEW_TRIP_DIMENSIONS}
                alignChildren="center"
                style={style.intermediateStopRow}
                rowLabel={
                  <Time
                    timeValues={{
                      aimedTime: call.aimedDepartureTime,
                      expectedTime: call.expectedDepartureTime,
                      isRealtime: call.realtime,
                    }}
                    roundingMethod="floor"
                  />
                }
                onPress={() => handleQuayPress(call.quay)}
              >
                <ThemeText>{call.quay.name}</ThemeText>
              </TripRow>
              {intermediateInfoTexts.length > 0 && (
                <TripRow
                  dimensionOverrides={NEW_TRIP_DIMENSIONS}
                  accessibilityLabel={intermediateInfoTexts
                    .map((l) => l.text)
                    .join(screenReaderPause)}
                  style={[style.notice, style.intermediateNotices]}
                >
                  <View style={style.intermediateNoticesContainer}>
                    {intermediateInfoTexts.map(({key, text}) => (
                      <ThemeText
                        key={key}
                        typography="body__m"
                        type="secondary"
                      >
                        {intermediateInfoTexts.length > 1 ? `• ${text}` : text}
                      </ThemeText>
                    ))}
                  </View>
                </TripRow>
              )}
            </View>
          );
        })}
    </>
  );
};

const getIntermediateInfoTexts = (
  call: Leg['intermediateEstimatedCalls'][number],
  t: TranslateFunction,
): {key: string; text: string}[] => {
  const callNotices = filterNotices(call.notices ?? []);
  return [
    call.forAlighting
      ? undefined
      : {
          key: 'noAlighting',
          text: t(dictionary.travel.noAlighting),
        },
    call.forBoarding
      ? undefined
      : {
          key: 'noBoarding',
          text: t(dictionary.travel.noBoarding),
        },
    ...callNotices.map((n) => ({key: n.id, text: n.text})),
  ].filter(isDefined);
};

function useWalkA11yLabel(
  leg: Leg,
  roundingMethod: 'floor' | 'ceil' = 'floor',
): string {
  const {t, language} = useTranslation();
  const isWalkTimeOfSignificance = significantWalkTime(leg.duration);
  const humanizedDistance = useHumanizeDistance(leg.distance);
  const durationText = secondsToDuration(leg.duration ?? 0, language);
  const time = formatToClock(leg.expectedStartTime, language, roundingMethod);
  const fromPlace = getPlaceName(leg.fromPlace);
  const toPlace = getPlaceName(leg.toPlace);

  const parts: string[] = [];

  if (isWalkTimeOfSignificance) {
    parts.push(
      t(
        TripDetailsTexts.trip.leg.walk.a11yLabel.base(
          time,
          durationText,
          fromPlace,
          toPlace,
        ),
      ),
    );
  } else {
    parts.push(
      t(
        TripDetailsTexts.trip.leg.walk.a11yLabel.baseShortWalk(
          time,
          fromPlace,
          toPlace,
        ),
      ),
    );
  }

  if (humanizedDistance) {
    parts.push(
      t(TripDetailsTexts.trip.leg.walk.a11yLabel.distance(humanizedDistance)),
    );
  }

  return parts.join('. ') + '.';
}

function useBikeA11yLabel(
  leg: Leg,
  roundingMethod: 'floor' | 'ceil' = 'floor',
): string {
  const {t, language} = useTranslation();
  const durationText = secondsToDuration(leg.duration ?? 0, language);
  const time = formatToClock(leg.expectedStartTime, language, roundingMethod);
  const fromPlace = getPlaceName(leg.fromPlace);
  const toPlace = getPlaceName(leg.toPlace);
  const humanizedDistance = useHumanizeDistance(leg.distance);

  const parts: string[] = [
    t(
      TripDetailsTexts.trip.leg.bicycle.a11yLabel.base(
        time,
        durationText,
        fromPlace,
        toPlace,
      ),
    ),
  ];

  if (humanizedDistance) {
    parts.push(
      t(
        TripDetailsTexts.trip.leg.bicycle.a11yLabel.distance(humanizedDistance),
      ),
    );
  }

  return parts.join('. ') + '.';
}

type WalkSectionProps = {
  leg: Leg;
  timeRounding?: 'floor' | 'ceil';
};

const WalkSection = ({leg, timeRounding = 'floor'}: WalkSectionProps) => {
  const {t, language} = useTranslation();
  const {theme} = useThemeContext();
  const isWalkTimeOfSignificance = significantWalkTime(leg.duration);
  const humanizedDistance = useHumanizeDistance(leg.distance);
  const durationText = secondsToDuration(leg.duration ?? 0, language);
  const a11yLabel = useWalkA11yLabel(leg, timeRounding);

  return (
    <TransferInfoRow
      decorated
      boxed
      svg={WalkFill}
      color={theme.color.transport.walk}
      iconAccessibilityLabel={t(getTranslatedModeName('foot'))}
      testID="footLeg"
      accessibilityLabel={a11yLabel}
    >
      <ThemeText typography="body__s" type="secondary">
        {isWalkTimeOfSignificance && humanizedDistance
          ? t(
              TripDetailsTexts.trip.leg.walk.labelWithDistance(
                durationText,
                humanizedDistance,
              ),
            )
          : isWalkTimeOfSignificance
            ? t(TripDetailsTexts.trip.leg.walk.label(durationText))
            : t(TripDetailsTexts.trip.leg.shortWalk)}
      </ThemeText>
    </TransferInfoRow>
  );
};

type BikeSectionProps = {
  leg: Leg;
  timeRounding?: 'floor' | 'ceil';
};

const BikeSection = ({leg, timeRounding = 'floor'}: BikeSectionProps) => {
  const {t, language} = useTranslation();
  const style = useSectionStyles();
  const durationText = secondsToDuration(leg.duration ?? 0, language);
  const humanizedDistance = useHumanizeDistance(leg.distance);
  const a11yLabel = useBikeA11yLabel(leg, timeRounding);

  return (
    <TripRow
      dimensionOverrides={NEW_TRIP_DIMENSIONS}
      testID="bikeLeg"
      accessibilityLabel={a11yLabel}
    >
      <View style={style.transportLine}>
        <TransportationIconBox
          mode={leg.mode}
          subMode={leg.line?.transportSubmode}
          iconSize="small"
          spacious
          rounded
        />
        <ThemeText typography="body__s" type="secondary">
          {humanizedDistance
            ? t(
                TripDetailsTexts.trip.leg.bicycle.labelWithDistance(
                  durationText,
                  humanizedDistance,
                ),
              )
            : t(TripDetailsTexts.trip.leg.bicycle.label(durationText))}
        </ThemeText>
      </View>
    </TripRow>
  );
};

const AuthorityRow = ({id, name, url}: AuthorityFragment) => {
  const style = useSectionStyles();
  const {t} = useTranslation();

  if (id === AUTHORITY) return null;
  if (!url) {
    return (
      <TripRow dimensionOverrides={NEW_TRIP_DIMENSIONS}>
        <View style={style.authoritySection}>
          <ThemeText typography="body__s" type="secondary">
            {t(TripDetailsTexts.trip.leg.buyTicketFrom) + ' ' + name}
          </ThemeText>
        </View>
      </TripRow>
    );
  }
  return (
    <TripRow dimensionOverrides={NEW_TRIP_DIMENSIONS} accessible={false}>
      <View style={style.authoritySection}>
        <View aria-hidden accessible={false}>
          <ThemeText typography="body__s" type="secondary">
            {t(TripDetailsTexts.trip.leg.buyTicketFrom)}
          </ThemeText>
        </View>
        <Button
          surfaceColor="accent"
          accessibilityRole="link"
          accessibilityLabel={t(
            TripDetailsTexts.trip.leg.buyTicketFromA11yLabel(name),
          )}
          leftIcon={{svg: ExternalLink}}
          onPress={() => url && openUrl(url)}
          mode="secondary"
          type="small"
          expanded={false}
          text={name}
        />
      </View>
    </TripRow>
  );
};

export function getPlaceName(place: Place): string {
  const fallback = place.name ?? '';
  return place.quay ? (getQuayName(place.quay) ?? fallback) : fallback;
}

export function mapLegToTimeValues(leg: Leg) {
  return {
    startTimes: {
      expectedTime: leg.expectedStartTime,
      aimedTime: leg.aimedStartTime,
      isRealtime: leg.realtime,
    },
    endTimes: {
      expectedTime: leg.expectedEndTime,
      aimedTime: leg.aimedEndTime,
      isRealtime: leg.realtime,
    },
  };
}

const useSectionStyles = StyleSheet.createThemeHook((theme) => ({
  legSection: {
    flex: 1,
  },
  legPath: {
    flex: 1,
  },
  a11yHelper: {
    position: 'absolute',
    top: -theme.spacing.medium,
    left: 0,
    width: '100%',
  },
  transportLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.small,
  },
  onDemandTransportLabel: {
    paddingTop: theme.spacing.xSmall,
  },
  secondaryTransportLabel: {
    paddingTop: theme.spacing.xSmall,
  },
  flexBookingOptions: {
    paddingVertical: theme.spacing.medium / 2,
  },
  intermediateStopRow: {
    minHeight: 60,
  },
  realtime: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing.small,
  },
  realtimeTextContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  // With large text sizes the follow button gets its own line, so the
  // realtime text is not squeezed into a narrow column beside it.
  realtimeTextContainerFullWidth: {
    minWidth: '100%',
  },
  followVehicleButton: {
    flexShrink: 0,
    marginLeft: 'auto',
  },
  realtimeIcon: {
    marginRight: theme.spacing.xSmall,
  },
  realtimeText: {
    flex: 1,
  },
  authoritySection: {
    rowGap: theme.spacing.medium,
  },
  intermediateStop: {
    flex: 1,
  },
  notice: {
    paddingTop: 0,
  },
  estimatedCallInfoContainer: {
    marginTop: -theme.spacing.xSmall,
  },
  intermediateNotices: {
    marginTop: -theme.spacing.medium,
  },
  intermediateNoticesContainer: {
    gap: theme.spacing.xSmall,
  },
}));
