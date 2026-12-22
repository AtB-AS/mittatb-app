import {Add} from '@atb/assets/svg/mono-icons/actions';
import SvgReorder from '@atb/assets/svg/mono-icons/actions/Reorder';
import {
  StoredLocationFavorite,
  useFavoritesContext,
} from '@atb/modules/favorites';
import {StyleSheet, Theme} from '@atb/theme';
import {FavoriteListTexts, useTranslation} from '@atb/translations';
import React, {Ref} from 'react';
import {
  FavoriteSectionItem,
  LinkSectionItem,
  Section,
} from '@atb/components/sections';
import {FullScreenView} from '@atb/components/screen-view';
import {View} from 'react-native';
import {ScreenHeading} from '@atb/components/heading';

type Props = {
  focusRef: Ref<any>;
  onPressFavorite: (item: StoredLocationFavorite) => void;
  onPressAdd: () => void;
  onPressSort: () => void;
};

export const FavoriteListScreenComponent = ({
  focusRef,
  onPressFavorite,
  onPressAdd,
  onPressSort,
}: Props) => {
  const style = useStyles();
  const {favorites} = useFavoritesContext();
  const {t} = useTranslation();
  const items = favorites ?? [];

  return (
    <FullScreenView
      focusRef={focusRef}
      headerProps={{
        title: t(FavoriteListTexts.header.title),
        leftButton: {type: 'back'},
      }}
      headerContent={(focusRef) => (
        <ScreenHeading
          ref={focusRef}
          text={t(FavoriteListTexts.header.title)}
        />
      )}
    >
      <View style={style.container}>
        <Section>
          {items.map((favorite, i) => (
            <FavoriteSectionItem
              key={favorite.id}
              favorite={favorite}
              accessibility={{
                accessibilityHint: t(FavoriteListTexts.favoriteItem.a11yHint),
              }}
              onPress={onPressFavorite}
              testID={'favorite' + i}
            />
          ))}
        </Section>

        <Section>
          {!!items.length && (
            <LinkSectionItem
              text={t(FavoriteListTexts.buttons.changeOrder)}
              onPress={onPressSort}
              rightIcon={{svg: SvgReorder}}
              testID="changeOrderButton"
            />
          )}
          <LinkSectionItem
            text={t(FavoriteListTexts.buttons.addFavorite)}
            onPress={onPressAdd}
            rightIcon={{svg: Add}}
            testID="addFavoriteButton"
          />
        </Section>
      </View>
    </FullScreenView>
  );
};

const useStyles = StyleSheet.createThemeHook((theme: Theme) => ({
  container: {
    padding: theme.spacing.medium,
    rowGap: theme.spacing.medium,
  },
}));
