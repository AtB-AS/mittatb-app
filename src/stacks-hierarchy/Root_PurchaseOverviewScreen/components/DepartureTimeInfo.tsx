import React from 'react';
import {StyleProp, View, ViewStyle} from 'react-native';
import {PurchaseOverviewTexts, useTranslation} from '@atb/translations';
import {formatToLongDateTime} from '@atb/utils/date';
import {ContentHeading} from '@atb/components/heading';
import {GenericSectionItem, Section} from '@atb/components/sections';
import {ThemeText} from '@atb/components/text';
import {ThemeIcon} from '@atb/components/theme-icon';
import {Time} from '@atb/assets/svg/mono-icons/time';
import {StyleSheet} from '@atb/theme';

type DepartureTimeInfoProps = {
  departureTime: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Read-only display of the departure time for a ticket bought from a trip in
 * travel search, where the departure is already chosen and can't be changed.
 */
export function DepartureTimeInfo({
  departureTime,
  style,
}: DepartureTimeInfoProps) {
  const {t, language} = useTranslation();
  const styles = useStyles();
  const title = t(PurchaseOverviewTexts.departureTime.title);
  const formattedTime = formatToLongDateTime(departureTime, language);

  return (
    <View style={style}>
      <ContentHeading text={title} />
      <Section>
        <GenericSectionItem
          accessibility={{
            accessible: true,
            accessibilityLabel: `${title}: ${formattedTime}`,
          }}
        >
          <View style={styles.row}>
            <ThemeIcon svg={Time} size="normal" />
            <ThemeText typography="body__m__strong" style={styles.text}>
              {formattedTime}
            </ThemeText>
          </View>
        </GenericSectionItem>
      </Section>
    </View>
  );
}

const useStyles = StyleSheet.createThemeHook((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.small,
  },
  text: {
    flex: 1,
  },
}));
