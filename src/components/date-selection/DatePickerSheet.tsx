import {StyleSheet, useThemeContext} from '@atb/theme';
import {DatePickerSheetTexts, useTranslation} from '@atb/translations';
import {useKeyboardHeight} from '@atb/utils/use-keyboard-height';
import React, {useState} from 'react';
import {View} from 'react-native';
import {RadioSegments} from '@atb/components/radio';
import {animateNextChange} from '@atb/utils/animation';
import type {
  DateOptionAndText,
  DateOptionAndValue,
} from '@atb/components/date-selection';
import {default as RNDatePicker} from 'react-native-date-picker';
import {getTimeZoneOffsetInMinutes, parseDate} from '@atb/utils/date';
import {useLocaleContext} from '@atb/modules/locale';
import {BottomSheetModal, BottomSheetModalMethods} from '../bottom-sheet';
import {giveFocus} from '@atb/utils/use-focus-on-load';
import {RefObject} from '@testing-library/react-native/build/types';
import {BottomSheetHeaderType} from '../bottom-sheet/use-bottom-sheet-header-type';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';

type Props<T extends string> = {
  initialDate?: string;
  initialOption: T;
  options: DateOptionAndText<T>[];
  heading?: string;
  onSave: (optionAndValue: DateOptionAndValue<T>) => void;
  bottomSheetModalRef: React.RefObject<BottomSheetModalMethods | null>;
  onCloseFocusRef: RefObject<View | null>;
  minimumDate?: Date;
};

/**
 * A date picker bottom sheet that should be used for selecting date and time in
 * the app. The date picker options (like "now", "departure", "arrival") are
 * customisable from the parent component.
 *
 * Note that when using the date picker option 'now' there is some specific
 * handling:
 * - The date picker component is not shown when 'now' are the selected option.
 * - Selecting 'now' sets the date to the current date and time.
 */
export const DatePickerSheet = <T extends string>({
  initialDate,
  initialOption,
  options,
  heading,
  onSave,
  bottomSheetModalRef,
  onCloseFocusRef,
  minimumDate,
}: Props<T>) => {
  const keyboardHeight = useKeyboardHeight();
  const styles = useStyles();
  const {t} = useTranslation();
  const {themeName} = useThemeContext();
  const locale = useLocaleContext();

  const [isSpinning, setIsSpinning] = useState(false);
  const [date, setDate] = useState(initialDate ?? new Date().toISOString());
  const [selectedOptionId, setSelectedOptionId] = useState<T>(initialOption);

  const nativeGesture = Gesture.Native().disallowInterruption(true);

  return (
    <BottomSheetModal
      bottomSheetModalRef={bottomSheetModalRef}
      heading={heading ?? t(DatePickerSheetTexts.heading)}
      bottomSheetHeaderType={BottomSheetHeaderType.Confirm}
      openCallback={() => {
        const firstNonNowOption = options.find(
          (o) => o.option !== 'now',
        )?.option;
        const switchFromNow = initialOption === 'now' && firstNonNowOption;
        setSelectedOptionId(switchFromNow ? firstNonNowOption : initialOption);
        if (switchFromNow) {
          setDate(new Date().toISOString());
        } else if (initialDate) {
          setDate(initialDate);
        }
      }}
      closeCallback={() => {
        onSave({option: selectedOptionId, date});
        giveFocus(onCloseFocusRef);
      }}
      overrideClose={() => isSpinning}
      closeOnBackdropPress={!isSpinning}
      enablePanDownToClose={!isSpinning}
    >
      <View style={[styles.container, {paddingBottom: keyboardHeight}]}>
        <RadioSegments
          activeIndex={options.findIndex((o) => o.option === selectedOptionId)}
          options={options.map((o) => ({
            text: o.text,
            onPress: () => {
              animateNextChange();
              setSelectedOptionId(o.option);
              if (o.option === 'now' || selectedOptionId === 'now')
                setDate(new Date().toISOString());
            },
          }))}
        />

        {selectedOptionId !== 'now' && (
          <GestureDetector gesture={nativeGesture}>
            <RNDatePicker
              date={parseDate(date)}
              onDateChange={(date) => {
                date.setSeconds(0, 0);
                setDate(date.toISOString());
              }}
              mode="datetime"
              minimumDate={minimumDate}
              locale={locale.localeString}
              onStateChange={(state) => setIsSpinning(state === 'spinning')}
              // Applies timezone offset between CET and UTC to enforce CET timezone on date picker
              timeZoneOffsetInMinutes={getTimeZoneOffsetInMinutes(
                parseDate(date),
              )}
              theme={themeName}
            />
          </GestureDetector>
        )}
      </View>
    </BottomSheetModal>
  );
};

const useStyles = StyleSheet.createThemeHook((theme) => {
  return {
    container: {
      paddingHorizontal: theme.spacing.medium,
      alignItems: 'center',
    },
    button: {marginVertical: theme.spacing.medium},
  };
});
