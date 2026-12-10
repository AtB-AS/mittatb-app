import {FullScreenView} from '@atb/components/screen-view';
import {ThemeText} from '@atb/components/text';
import {RootStackScreenProps} from '@atb/stacks-hierarchy/navigation-types';
import {
  getTextForLanguage,
  PurchaseOverviewTexts,
  useTranslation,
} from '@atb/translations';
import {ScrollView, View} from 'react-native';
import {StyleSheet, useThemeContext} from '@atb/theme';
import {GenericSectionItem, Section} from '@atb/components/sections';
import {TransportationIconBoxList} from '@atb/components/icon-box';
import {ContentHeading, ScreenHeading} from '@atb/components/heading';
import {
  getReferenceDataName,
  useFirestoreConfigurationContext,
} from '@atb/modules/configuration';
import {TipsAndInformation} from './tips-and-information/TipsAndInformation';
import {useOperatorBenefitsForFareProduct} from '@atb/modules/mobility';
import {MobilityBenefitSectionItem} from '@atb/modules/mobility';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {useGetFareProductsQuery} from '@atb/modules/ticketing';
import {FlexTicketDiscountInfo} from '@atb/stacks-hierarchy/Root_PurchaseOverviewScreen/components/FlexTicketDiscountInfo';
import React from 'react';
import {useFocusOnLoad} from '@atb/utils/use-focus-on-load';
import type {UserProfileWithCountAndOffer} from '@atb/stacks-hierarchy/Root_PurchaseOverviewScreen/use-offer-state';

type Props = RootStackScreenProps<'Root_TicketInformationScreen'>;

/**
 * The user profile id when all selected travellers have the same profile (e.g.
 * one child), so benefits not available for that profile can be left out.
 * Otherwise undefined, which shows all benefits for the product.
 */
const getSingleSelectedUserProfileId = (
  userProfiles: UserProfileWithCountAndOffer[] | undefined,
): string | undefined => {
  const selected = userProfiles?.filter((u) => u.count > 0) ?? [];
  return selected.length === 1 ? selected[0].id : undefined;
};

export const Root_TicketInformationScreen = ({navigation, route}: Props) => {
  const {
    preassignedFareProductId,
    userProfilesWithCountAndOffer,
    userProfileId,
  } = route.params;

  const {t, language} = useTranslation();
  const styles = useStyle();
  const {theme} = useThemeContext();
  const themeColor = theme.color.background.neutral[1];
  const {fareProductTypeConfigs} = useFirestoreConfigurationContext();
  const {data: preassignedFareProducts} = useGetFareProductsQuery();

  const {isTipsAndInformationEnabled} = useFeatureTogglesContext();
  const {benefits} = useOperatorBenefitsForFareProduct(
    preassignedFareProductId,
    userProfileId ??
      getSingleSelectedUserProfileId(userProfilesWithCountAndOffer),
  );

  const preassignedFareProduct = preassignedFareProducts.find(
    (p) => p.id === preassignedFareProductId,
  );
  const fareProductTypeConfig = fareProductTypeConfigs.find(
    (f) => f.type === preassignedFareProduct?.type,
  );

  const focusRef = useFocusOnLoad(navigation);

  return (
    <FullScreenView
      focusRef={focusRef}
      headerProps={{
        title: t(
          PurchaseOverviewTexts.ticketInformation.informationDetails.title,
        ),
        leftButton: {type: 'back'},
      }}
      headerContent={(focusRef) => (
        <ScreenHeading
          ref={focusRef}
          text={t(
            PurchaseOverviewTexts.ticketInformation.informationDetails.title,
          )}
        />
      )}
      contentColor={themeColor}
    >
      <ScrollView contentContainerStyle={styles.container}>
        {preassignedFareProduct && (
          <>
            <ContentHeading
              text={t(
                PurchaseOverviewTexts.ticketInformation.informationDetails
                  .descriptionHeading,
              )}
            />
            <Section>
              <GenericSectionItem>
                <View style={styles.descriptionContainer}>
                  {fareProductTypeConfig && (
                    <View style={styles.descriptionHeading}>
                      <TransportationIconBoxList
                        iconSize="xSmall"
                        modes={fareProductTypeConfig?.transportModes}
                      />
                      <ThemeText typography="body__m__strong">
                        {getReferenceDataName(preassignedFareProduct, language)}
                      </ThemeText>
                    </View>
                  )}
                  <ThemeText typography="body__s" isMarkdown={true}>
                    {getTextForLanguage(
                      preassignedFareProduct.productDescription,
                      language,
                    )}
                  </ThemeText>
                </View>
              </GenericSectionItem>
              {benefits?.map((b) => (
                <MobilityBenefitSectionItem benefit={b} key={b.operatorId} />
              ))}
            </Section>
          </>
        )}
        {userProfilesWithCountAndOffer && (
          <FlexTicketDiscountInfo
            userProfiles={userProfilesWithCountAndOffer}
          />
        )}
        {isTipsAndInformationEnabled && (
          <>
            <ContentHeading
              text={t(
                PurchaseOverviewTexts.ticketInformation.informationDetails
                  .tipsInformation,
              )}
            />
            <TipsAndInformation />
          </>
        )}
      </ScrollView>
    </FullScreenView>
  );
};

const useStyle = StyleSheet.createThemeHook((theme) => {
  return {
    container: {
      marginHorizontal: theme.spacing.medium,
      marginBottom: theme.spacing.medium,
      rowGap: theme.spacing.small,
    },
    descriptionContainer: {
      flex: 1,
    },
    descriptionHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xSmall,
      marginBottom: theme.spacing.small,
      flexShrink: 1,
    },
  };
});
