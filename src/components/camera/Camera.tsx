import {StyleSheet, useThemeContext} from '@atb/theme';
import {RefObject, useMemo, useRef, useState} from 'react';
import {Platform, View} from 'react-native';
import {CaptureButton} from './CaptureButton';
import {PhotoFile} from './types';
import CameraTexts from '@atb/translations/components/Camera';
import {useTranslation} from '@atb/translations';
import {FilterChip} from '../filter-chip';
import {
  Camera as CameraApi,
  Camera as VisionCamera,
  CameraDevice,
  getCameraFormat,
  useCameraDevice,
  useCodeScanner,
} from 'react-native-vision-camera';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Flash, NoFlash} from '@atb/assets/svg/mono-icons/miscellaneous';
import {useIsFocusedAndActive} from '@atb/utils/use-is-focused-and-active';
import {errorToMetadata, logToBugsnag} from '@atb/utils/bugsnag-utils';
import DeviceInfo from 'react-native-device-info';
import {SessionReplayMask} from '@atb/modules/analytics';

const is4by3 = (width: number, height: number) =>
  Math.abs(width / height - 4 / 3) < 0.01;

/**
 * Picks a format where both the preview and the photo are 4:3, so the
 * viewfinder (with resizeMode contain) shows exactly what ends up in the
 * captured photo. Among those, prefer a ~12 MP photo and a 1920x1440 preview:
 * on iOS the preview resolution follows the format, and without a resolution
 * target the lowest one (e.g. 192x144) is picked, giving a blurry viewfinder.
 * Falls back to the closest match if no format is 4:3 for both.
 */
const getPhotoFormat = (device: CameraDevice) => {
  const candidates = device.formats.filter(
    (f) =>
      is4by3(f.photoWidth, f.photoHeight) &&
      is4by3(f.videoWidth, f.videoHeight),
  );
  return getCameraFormat(
    {
      ...device,
      formats: candidates.length > 0 ? candidates : device.formats,
    },
    [
      {photoAspectRatio: 4 / 3},
      {videoAspectRatio: 4 / 3},
      {photoResolution: {width: 4032, height: 3024}},
      {videoResolution: {width: 1920, height: 1440}},
    ],
  );
};

type PhotoProps = {
  mode: 'photo';
  onCapture: (photo: PhotoFile) => void;
};
type QrProps = {
  mode: 'qr';
  onCapture: (qr: string) => void;
};

type Props = {
  focusRef?: RefObject<any>;
  bottomButtonNode?: React.ReactNode;
} & (PhotoProps | QrProps);

export const Camera = ({
  mode,
  onCapture,
  focusRef,
  bottomButtonNode,
}: Props) => {
  const camera = useRef<CameraApi>(null);
  const styles = useStyles();
  const {t} = useTranslation();
  const [torch, setTorch] = useState<'on' | 'off'>('off');
  const {theme} = useThemeContext();
  const device = useCameraDevice('back');
  const photoFormat = useMemo(
    () =>
      mode === 'photo' && device && device.formats.length > 0
        ? getPhotoFormat(device)
        : undefined,
    [mode, device],
  );
  const [footerHeight, setFooterHeight] = useState(0);
  const {bottom: safeBottomInset} = useSafeAreaInsets();
  const isFocused = useIsFocusedAndActive();

  const handleCapture = async () => {
    const isEmulator = await DeviceInfo.isEmulator();
    if (__DEV__ && isEmulator && mode === 'photo') {
      onCapture({path: 'https://picsum.photos/1080/1920'});
      return;
    }

    if (mode === 'photo') {
      try {
        const photo: PhotoFile | undefined = await camera.current?.takePhoto({
          flash: 'off',
          enableShutterSound: Platform.OS === 'android',
        });
        if (photo?.path) {
          const path =
            Platform.OS === 'android' ? `file://${photo.path}` : photo.path;
          onCapture({path});
        }
      } catch (e) {
        console.error('Capture error', e);
        logToBugsnag(`Camera capture error ${e}`, errorToMetadata(e));
      }
    }
  };

  const codeScanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: (codes) => {
      if (mode !== 'qr') return;
      const value = codes[0]?.value;
      if (value) onCapture(value);
    },
  });

  return (
    <>
      {device && (
        <View style={styles.container}>
          <SessionReplayMask
            style={[
              StyleSheet.absoluteFill,
              mode === 'photo' && {bottom: footerHeight},
            ]}
          >
            <VisionCamera
              ref={camera}
              style={StyleSheet.absoluteFill}
              enableZoomGesture={true}
              device={device}
              isActive={isFocused}
              format={mode === 'photo' ? photoFormat : undefined}
              resizeMode={mode === 'photo' ? 'contain' : 'cover'}
              video={false}
              audio={false}
              photo={mode === 'photo'}
              torch={device?.hasTorch ? torch : undefined}
              codeScanner={mode === 'qr' ? codeScanner : undefined}
            />
          </SessionReplayMask>

          {mode === 'qr' && (
            <View pointerEvents="none" style={styles.qrFrame} />
          )}
          <FilterChip
            onPress={() => setTorch(torch === 'on' ? 'off' : 'on')}
            style={[
              styles.flashlightButton,
              footerHeight > 0
                ? {marginBottom: theme.spacing.medium + footerHeight}
                : {marginBottom: safeBottomInset + theme.spacing.medium},
            ]}
            text={t(CameraTexts.flashlight.default)}
            selected={torch === 'on'}
            rightIcon={torch === 'on' ? {svg: Flash} : {svg: NoFlash}}
          />
        </View>
      )}
      {mode !== 'qr' || bottomButtonNode ? (
        <View
          style={styles.footerWrapper}
          onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}
        >
          {mode !== 'qr' && (
            <CaptureButton
              style={styles.captureButton}
              onCapture={handleCapture}
              focusRef={focusRef}
            />
          )}
          {bottomButtonNode}
        </View>
      ) : null}
    </>
  );
};

const useStyles = StyleSheet.createThemeHook(
  (theme, {bottom, left, right}, {height}) => {
    return {
      container: {
        flex: 1,
      },
      qrFrame: {
        position: 'absolute',
        alignSelf: 'center',
        marginLeft: left,
        marginRight: right,
        bottom: height / 2,
        transform: [{translateY: 100}],
        width: 200,
        height: 200,
        borderColor: 'white',
        borderWidth: 2,
      },
      captureButton: {
        marginTop: theme.spacing.medium,
        alignItems: 'center',
      },
      flashlightButton: {
        position: 'absolute',
        bottom: 0,
        alignSelf: 'center',
        marginLeft: left,
        marginRight: right,
      },
      footerWrapper: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingTop: theme.spacing.large,
        paddingBottom: bottom,
        paddingLeft: left,
        paddingRight: right,
        alignItems: 'center',
        gap: theme.spacing.large,
        backgroundColor: 'black',
      },
    };
  },
);
