/**
 * Based on https://github.com/staltz/react-native-emoji-picker-staltz
 * Copyright (c) 2016 Yonah Forst
 * Modifications: Copyright (c) 2020 Andre 'Staltz' Medeiros
 * MIT
 */
import {ThemeText} from '@atb/components/text';
import {StyleSheet, useSafeAreaPadding} from '@atb/theme';
import {BottomSheetSectionList} from '@gorhom/bottom-sheet';
import emoji from 'emoji-datasource';
import {chunk, groupBy, mapValues, orderBy} from 'lodash';
import React, {memo, useCallback, useEffect, useState} from 'react';
import {
  Dimensions,
  Platform,
  ScaledSize,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import {AddEditFavoriteTexts, useTranslation} from '@atb/translations';
import {
  BottomSheetHeaderType,
  BottomSheetModal,
  BottomSheetModalMethods,
} from '@atb/components/bottom-sheet';
import {giveFocus} from '@atb/utils/use-focus-on-load';

// Polyfill for Android
require('string.fromcodepoint');

// Conversion of codepoints and surrogate pairs. See more here:
// https://mathiasbynens.be/notes/javascript-unicode
// https://mathiasbynens.be/notes/javascript-escapes#unicode-code-point
// and `String.fromCodePoint` on MDN
function charFromUtf16(utf16: string) {
  return String.fromCodePoint(
    ...(utf16.split('-').map((u) => '0x' + u) as any),
  );
}

function charFromEmojiObj(obj: any) {
  return charFromUtf16(obj.unified);
}

const blocklistedEmojis = ['white_frowning_face', 'keycap_star', 'eject'];

const filteredEmojis = emoji.filter((e: any) => {
  if (blocklistedEmojis.includes(e.short_name)) return false;
  if (Platform.OS === 'android') {
    const version = parseFloat(e.added_in);
    if (Platform.Version < 26) return version < 0.7; // basic support, no genders no skintones
    if (version <= 5.0) return Platform.Version >= 26; // Android 8
    if (version <= 11.0) return Platform.Version >= 28; // Android 9
    if (version <= 12.0) return Platform.Version >= 29; // Android 10
    if (version <= 13) return Platform.Version >= 30;
    // Android 11
    else return false;
  } else {
    return true;
  }
});

// sort emojis by 'sort_order' then group them into categories
const groupedAndSorted = groupBy(
  orderBy(filteredEmojis, 'sort_order'),
  'category',
);

// convert the emoji object to a character
const emojisByCategory = mapValues(groupedAndSorted, (group: any) =>
  group.map(charFromEmojiObj),
);

type LocalizedCategories = [
  string, // Smileys & Emotion
  string, // People & Body
  string, // Animals & Nature
  string, // Food & Drink
  string, // Activities
  string, // Travel & Places
  string, // Objects
  string, // Symbols
  // string, // Flags
];

const CATEGORIES: LocalizedCategories = [
  'Smileys & Emotion',
  'People & Body',
  'Animals & Nature',
  'Food & Drink',
  'Activities',
  'Travel & Places',
  'Objects',
  'Symbols',
  // 'Flags',
  // TODO: Flags category has too many missing emojis in various configurations
  // of Android versions, and the data in emoji-datasource is not accurate
  // enough to filter them properly, so we're postponing the support for Flag
  // as reactions.
];

const EMOJIS_PER_ROW = 8;
const PADDING = 5;

type EmojiSection = {category: string; data: string[][]};

const EMOJI_SECTIONS: EmojiSection[] = CATEGORIES.map((category) => ({
  category,
  data: chunk(emojisByCategory[category], EMOJIS_PER_ROW),
}));

const useStyles = StyleSheet.createThemeHook((theme) => ({
  headerText: {
    padding: theme.spacing.xSmall,
    color: theme.color.foreground.dynamic.primary,
    justifyContent: 'center',
    textAlignVertical: 'center',
  },

  sectionHeader: {
    paddingTop: theme.spacing.xLarge,
  },
  emojiRow: {
    flexDirection: 'row',
  },
  emoji: {
    color: theme.color.foreground.dynamic.primary,
  },
  clearButton: {
    padding: theme.spacing.medium,
    textAlign: 'center',
    textAlignVertical: 'center',
  },
}));

type EmojiRowProps = {
  emojis: string[];
  cellWidth: number;
  onEmojiSelected: (e: string) => void;
};
const EmojiRow = memo(({emojis, cellWidth, onEmojiSelected}: EmojiRowProps) => {
  const styles = useStyles();
  const fontSize = cellWidth - PADDING * 2;

  const style = {
    width: cellWidth,
    fontSize,
    textAlign: 'center' as const,
    lineHeight: fontSize + PADDING,
    paddingVertical: PADDING,
  };

  return (
    <View style={styles.emojiRow}>
      {emojis.map((e) => (
        <Text
          style={[styles.emoji, style]}
          key={e}
          maxFontSizeMultiplier={1}
          onPress={() => onEmojiSelected(e)}
        >
          {e}
        </Text>
      ))}
    </View>
  );
});

type Props = {
  value: string | null;
  onEmojiSelected: (e: string | null) => void;
  headerStyle?: TextStyle;
  localizedCategories?: LocalizedCategories;
  closeOnSelect?: boolean;
  clearButtonStyle?: ViewStyle;
  clearButtonText?: string;
  bottomSheetModalRef: React.RefObject<BottomSheetModalMethods | null>;
  onCloseFocusRef: React.RefObject<View | null>;
};
export const EmojiSheet = ({
  onEmojiSelected,
  headerStyle,
  localizedCategories,
  closeOnSelect,
  bottomSheetModalRef,
  onCloseFocusRef,
}: Props) => {
  const {t} = useTranslation();
  const styles = useStyles();
  const screenWidth = useScreenWidth();
  const {left, right, bottom} = useSafeAreaPadding();
  const cellWidth = (screenWidth - left - right) / EMOJIS_PER_ROW;

  const onClick = useCallback(
    (emoji: string) => {
      onEmojiSelected(emoji);
      if (closeOnSelect) {
        bottomSheetModalRef.current?.dismiss();
      }
    },
    [onEmojiSelected, closeOnSelect, bottomSheetModalRef],
  );

  return (
    <BottomSheetModal
      bottomSheetModalRef={bottomSheetModalRef}
      heading={t(AddEditFavoriteTexts.emojiSheet.title)}
      bottomSheetHeaderType={BottomSheetHeaderType.Close}
      closeCallback={() => giveFocus(onCloseFocusRef)}
      disableScrollView={true}
      enableDynamicSizing={false}
      snapPoints={['90%']}
    >
      <BottomSheetSectionList
        sections={EMOJI_SECTIONS}
        keyExtractor={(emojis: string[]) => emojis[0]}
        renderSectionHeader={({section}: {section: EmojiSection}) => (
          <View style={styles.sectionHeader}>
            <ThemeText style={[styles.headerText, headerStyle]}>
              {localizedCategories
                ? localizedCategories[CATEGORIES.indexOf(section.category)]
                : section.category}
            </ThemeText>
          </View>
        )}
        renderItem={({item}: {item: string[]}) => (
          <EmojiRow
            emojis={item}
            cellWidth={cellWidth}
            onEmojiSelected={onClick}
          />
        )}
        stickySectionHeadersEnabled={false}
        initialNumToRender={15}
        maxToRenderPerBatch={4}
        windowSize={5}
        keyboardShouldPersistTaps="handled"
        alwaysBounceVertical={false}
        contentContainerStyle={{
          paddingLeft: left,
          paddingRight: right,
          paddingBottom: bottom,
        }}
      />
    </BottomSheetModal>
  );
};

type CallbackType = {
  screen: ScaledSize;
};
const screen = Dimensions.get('screen');
function useScreenWidth() {
  const [width, setDimensions] = useState<number>(screen.width);

  const onChange = ({screen}: CallbackType) => {
    setDimensions(screen.width);
  };

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', onChange);

    return () => {
      subscription.remove();
    };
  });

  return width;
}
