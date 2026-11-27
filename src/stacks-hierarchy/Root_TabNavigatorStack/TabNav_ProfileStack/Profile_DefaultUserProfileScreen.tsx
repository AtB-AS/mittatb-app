import React from 'react';
import {View} from 'react-native';
import {RadioGroupSection} from '@atb/components/sections';
import {usePreferencesContext} from '@atb/modules/preferences';
import {StyleSheet, Theme} from '@atb/theme';
import {
  getTextForLanguage,
  UserProfileSettingsTexts,
  useTranslation,
} from '@atb/translations';
import {
  getReferenceDataName,
  useFirestoreConfigurationContext,
  UserProfile,
} from '@atb/modules/configuration';
import {FullScreenView} from '@atb/components/screen-view';
import {ContentHeading, ScreenHeading} from '@atb/components/heading';
import {ProfileScreenProps} from './navigation-types';
import {useFocusOnLoad} from '@atb/utils/use-focus-on-load';

type Props = ProfileScreenProps<'Profile_DefaultUserProfileScreen'>;

export const Profile_DefaultUserProfileScreen = ({navigation}: Props) => {
  const focusRef = useFocusOnLoad(navigation);
  const {
    setPreference,
    preferences: {defaultUserTypeString},
  } = usePreferencesContext();

  const styles = useStyles();
  const {t, language} = useTranslation();

  const {userProfiles} = useFirestoreConfigurationContext();

  const selectedProfile =
    userProfiles.find(
      (userProfile) => userProfile.userTypeString === defaultUserTypeString,
    ) ?? userProfiles[0];

  const selectableUserProfiles = userProfiles.filter(
    (profile) => !profile.hideFromDefaultTravellerSelection,
  );

  return (
    <FullScreenView
      focusRef={focusRef}
      headerProps={{
        title: t(UserProfileSettingsTexts.header.title),
        leftButton: {type: 'back'},
      }}
      headerContent={(focusRef) => (
        <ScreenHeading
          ref={focusRef}
          text={t(UserProfileSettingsTexts.header.title)}
        />
      )}
    >
      <View style={styles.content}>
        <ContentHeading text={t(UserProfileSettingsTexts.description)} />
        <RadioGroupSection<UserProfile>
          items={selectableUserProfiles}
          keyExtractor={(u) => u.id}
          itemToText={(u) => getReferenceDataName(u, language)}
          itemToSubtext={(u) =>
            getTextForLanguage(u.alternativeDescriptions, language)
          }
          selected={selectedProfile}
          onSelect={(u) =>
            setPreference({defaultUserTypeString: u.userTypeString})
          }
        />
      </View>
    </FullScreenView>
  );
};

const useStyles = StyleSheet.createThemeHook((theme: Theme) => ({
  content: {
    marginVertical: theme.spacing.medium,
    rowGap: theme.spacing.small,
  },
}));
