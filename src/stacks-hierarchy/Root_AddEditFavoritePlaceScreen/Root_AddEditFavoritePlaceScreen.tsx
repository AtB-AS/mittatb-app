import SvgConfirm from '@atb/assets/svg/mono-icons/actions/Confirm';
import SvgDelete from '@atb/assets/svg/mono-icons/actions/Delete';
import {Pin} from '@atb/assets/svg/mono-icons/map';
import {Button} from '@atb/components/button';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {FullScreenHeader} from '@atb/components/screen-header';
import {ScreenReaderAnnouncement} from '@atb/components/screen-reader-announcement';
import {ThemeText} from '@atb/components/text';
import {ThemeIcon} from '@atb/components/theme-icon';
import {useFavoritesContext} from '@atb/modules/favorites';
import {
  toSingleLocation,
  usePendingLocationSearchStore,
} from '@atb/stacks-hierarchy/Root_LocationSearchByTextScreen';
import {StyleSheet, Theme} from '@atb/theme';
import {
  AddEditFavoriteTexts,
  LocationSearchTexts,
  useTranslation,
} from '@atb/translations';
import React, {useEffect, useRef, useState} from 'react';
import {Alert, Keyboard, ScrollView, View} from 'react-native';
import {EmojiSheet} from './EmojiSheet';
import {RootStackScreenProps} from '@atb/stacks-hierarchy';
import {useScrollBorder} from '@atb/utils/use-scroll-border';
import {
  ButtonSectionItem,
  LocationInputSectionItem,
  Section,
  TextInputSectionItem,
} from '@atb/components/sections';
import {FullScreenFooter} from '@atb/components/screen-footer';
import {BottomSheetModalMethods} from '@atb/components/bottom-sheet';

export type Props = RootStackScreenProps<'Root_AddEditFavoritePlaceScreen'>;

const RESULT_KEY = 'Root_AddEditFavoritePlaceScreen--searchLocation';

const getThemeColor = (theme: Theme) => theme.color.background.neutral[1];

export const Root_AddEditFavoritePlaceScreen = ({navigation, route}: Props) => {
  const styles = useStyles();
  const {onScroll, isScrolled} = useScrollBorder();
  const {
    addFavoriteLocation: addFavorite,
    removeFavoriteLocation: removeFavorite,
    updateFavoriteLocation: updateFavorite,
  } = useFavoritesContext();
  const editItem = route?.params?.editItem;
  const {t} = useTranslation();

  const [errorMessage, setErrorMessage] = useState<string | undefined>(
    undefined,
  );
  const [emoji, setEmoji] = useState<string | undefined>(editItem?.emoji);
  const [name, setName] = useState<string>(editItem?.name ?? '');
  const location =
    toSingleLocation(route.params?.searchLocation) ?? editItem?.location;
  const bottomSheetModalRef = useRef<BottomSheetModalMethods | null>(null);
  const onCloseFocusRef = useRef<View | null>(null);
  const {pendingResult, clearPendingResult} = usePendingLocationSearchStore();

  useEffect(() => {
    if (pendingResult?.key === RESULT_KEY) {
      navigation.setParams({searchLocation: pendingResult.location});
      clearPendingResult();
    }
  }, [pendingResult, clearPendingResult, navigation]);

  useEffect(() => setEmoji(editItem?.emoji), [editItem?.emoji]);

  useEffect(() => {
    if (errorMessage && location) {
      setErrorMessage(undefined);
    }
  }, [location, errorMessage]);

  // @TODO This must be fixed so that the emoji item it self is stored
  // in favorites, or some lookup to set selected item inside emoji panel.

  const save = async () => {
    if (!location || location.resultType === 'geolocation') {
      setErrorMessage(t(AddEditFavoriteTexts.save.notSelectedFromError));
      return;
    }
    const newFavorite = {
      name: !name ? location?.name : name,
      location,
      emoji,
    };
    if (editItem) {
      // Update existing
      await updateFavorite({...newFavorite, id: editItem.id});
    } else {
      // Add new
      await addFavorite(newFavorite);
    }

    Keyboard.dismiss();
    const onCompleteRouteName = route.params?.onCompleteRouteName;
    if (onCompleteRouteName) {
      navigation.popTo(onCompleteRouteName);
    } else {
      navigation.popToTop();
    }
  };

  const deleteItem = async () => {
    Alert.alert(
      t(AddEditFavoriteTexts.delete.label),
      t(AddEditFavoriteTexts.delete.confirmWarning),
      [
        {
          text: t(AddEditFavoriteTexts.cancel.label),
          style: 'cancel',
        },
        {
          text: t(AddEditFavoriteTexts.delete.label),
          style: 'destructive',
          onPress: async () => {
            if (!editItem) return;
            await removeFavorite(editItem.id);
            navigation.goBack();
          },
        },
      ],
    );
  };

  const openEmojiSheet = () => {
    bottomSheetModalRef.current?.present();
  };

  const openEmojiPopup = () => {
    Keyboard.dismiss();
    openEmojiSheet();
  };

  return (
    <View style={styles.container}>
      <FullScreenHeader
        title={
          editItem
            ? t(AddEditFavoriteTexts.header.titleEdit)
            : t(AddEditFavoriteTexts.header.title)
        }
        showBorder={isScrolled}
        rightButton={
          route.params.transitionOverride !== 'slide-from-right'
            ? {type: 'close'}
            : undefined
        }
        leftButton={
          route.params.transitionOverride === 'slide-from-right'
            ? {type: 'back'}
            : undefined
        }
      />

      <ScrollView
        style={styles.innerContainer}
        contentContainerStyle={styles.scrollContent}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <ScreenReaderAnnouncement message={errorMessage} />
        {errorMessage && (
          <MessageInfoBox
            style={styles.errorMessageBox}
            message={errorMessage}
            type="error"
          />
        )}

        <Section style={styles.section}>
          <LocationInputSectionItem
            label={t(AddEditFavoriteTexts.fields.location.label)}
            location={location}
            onPress={() => {
              clearPendingResult();
              navigation.navigate('Root_LocationSearchByTextScreen', {
                resultKey: RESULT_KEY,
                title: t(LocationSearchTexts.header.title.place),
                label: t(AddEditFavoriteTexts.fields.location.label),
                favoriteChipTypes: ['location', 'map'],
                initialLocation: location,
                onlyStopPlacesCheckboxInitialState: false,
              });
            }}
            testID="locationSearchButton"
          />
        </Section>

        <Section style={styles.section}>
          <TextInputSectionItem
            label={t(AddEditFavoriteTexts.fields.name.label)}
            onChangeText={setName}
            value={name}
            editable
            autoCapitalize="sentences"
            accessibilityHint={t(AddEditFavoriteTexts.fields.name.a11yHint)}
            placeholder={t(AddEditFavoriteTexts.fields.name.placeholder)}
            testID="nameInput"
          />
        </Section>
        <View style={styles.emojiRow}>
          <Section style={styles.emojiSection}>
            <ButtonSectionItem
              onPress={openEmojiPopup}
              accessibilityLabel={t(AddEditFavoriteTexts.fields.icon.a11yLabel)}
              accessibilityHint={t(AddEditFavoriteTexts.fields.icon.a11yHint)}
              label={t(AddEditFavoriteTexts.fields.icon.label)}
              icon="expand-more"
              value={
                !emoji ? (
                  <ThemeIcon svg={Pin} />
                ) : (
                  <ThemeText typography="body__m">{emoji}</ThemeText>
                )
              }
              testID="iconButton"
              focusRef={onCloseFocusRef}
            />
          </Section>
          {emoji && (
            <Button
              surfaceColor="accent"
              expanded={false}
              text={t(AddEditFavoriteTexts.emojiSheet.rightButton)}
              type="small"
              mode="secondary"
              onPress={() => {
                setEmoji(undefined);
              }}
              style={{
                alignSelf: 'center',
              }}
            />
          )}
        </View>
      </ScrollView>

      <FullScreenFooter avoidKeyboard={true}>
        <View style={styles.buttonContainer}>
          {editItem && (
            <Button
              expanded={true}
              onPress={deleteItem}
              surfaceColor="error"
              rightIcon={{svg: SvgDelete}}
              text={t(AddEditFavoriteTexts.delete.label)}
              testID="deleteButton"
            />
          )}

          <Button
            surfaceColor="accent"
            expanded={true}
            onPress={save}
            rightIcon={{svg: SvgConfirm}}
            text={t(AddEditFavoriteTexts.save.label)}
            testID="saveButton"
          />
        </View>
      </FullScreenFooter>

      <EmojiSheet
        localizedCategories={[
          t(AddEditFavoriteTexts.emojiSheet.categories.smileys),
          t(AddEditFavoriteTexts.emojiSheet.categories.people),
          t(AddEditFavoriteTexts.emojiSheet.categories.animals),
          t(AddEditFavoriteTexts.emojiSheet.categories.food),
          t(AddEditFavoriteTexts.emojiSheet.categories.activities),
          t(AddEditFavoriteTexts.emojiSheet.categories.travel),
          t(AddEditFavoriteTexts.emojiSheet.categories.objects),
          t(AddEditFavoriteTexts.emojiSheet.categories.symbols),
        ]}
        value={emoji ?? null}
        closeOnSelect={true}
        onEmojiSelected={(emoji) => {
          if (emoji == null) {
            setEmoji(undefined);
          } else {
            setEmoji(emoji);
          }
        }}
        bottomSheetModalRef={bottomSheetModalRef}
        onCloseFocusRef={onCloseFocusRef}
      />
    </View>
  );
};
const useStyles = StyleSheet.createThemeHook((theme, {left, right}) => ({
  container: {
    flex: 1,
    backgroundColor: getThemeColor(theme).background,
  },
  buttonContainer: {
    marginBottom: theme.spacing.large,
    rowGap: theme.spacing.medium,
  },
  emojiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: theme.spacing.medium,
    marginHorizontal: theme.spacing.medium,
    marginBottom: theme.spacing.small,
  },
  emojiSection: {width: '50%'},
  section: {
    marginHorizontal: theme.spacing.medium,
    marginBottom: theme.spacing.small,
  },
  innerContainer: {
    flex: 1,
    paddingTop: theme.spacing.medium,
  },
  scrollContent: {
    paddingLeft: left - theme.spacing.medium,
    paddingRight: right - theme.spacing.medium,
  },
  errorMessageBox: {
    marginHorizontal: theme.spacing.medium,
    marginBottom: theme.spacing.medium,
  },
}));
