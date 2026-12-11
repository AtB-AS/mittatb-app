import {PhotoFile} from '@atb/components/camera';
import {PhotoCapture} from '@atb/components/PhotoCapture';
import {RootStackScreenProps} from '@atb/stacks-hierarchy';
import {ContactShmoOperatorTexts} from '@atb/translations/screens/ContactScooterOperator';
import {useTranslation} from '@atb/translations';
import {useIsFocused} from '@react-navigation/native';
import {useCallback} from 'react';
import {usePendingSupportPhotoStore} from './use-support-images';

export type Root_SupportPhotoScreenProps =
  RootStackScreenProps<'Root_SupportPhotoScreen'>;

export const Root_SupportPhotoScreen = ({
  navigation,
  route,
}: Root_SupportPhotoScreenProps) => {
  const {t} = useTranslation();
  const isFocused = useIsFocused();
  const setPendingPhoto = usePendingSupportPhotoStore(
    (state) => state.setPendingPhoto,
  );

  const isDebug = route.params?.debug ?? false;

  const onGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const onConfirmImage = useCallback(
    (file: PhotoFile) => {
      if (!isDebug) setPendingPhoto(file.path);
      navigation.goBack();
    },
    [navigation, setPendingPhoto, isDebug],
  );

  return (
    <PhotoCapture
      onConfirmImage={onConfirmImage}
      onGoBack={onGoBack}
      title={t(ContactShmoOperatorTexts.image.camera.title)}
      isFocused={isFocused}
    />
  );
};
