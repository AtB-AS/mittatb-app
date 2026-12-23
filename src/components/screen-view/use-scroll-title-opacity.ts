import {useState} from 'react';
import {useAccessibilityContext} from '@atb/modules/accessibility';
import {useLayout} from '@atb/utils/use-layout';

export const useScrollTitleOpacity = (animateTitle: boolean) => {
  const {isScreenReaderEnabled} = useAccessibilityContext();
  const titleShouldAnimate = animateTitle && !isScreenReaderEnabled;
  const {onLayout: onHeaderContentLayout, height: headerContentHeight} =
    useLayout();
  const [textOpacity, setTextOpacity] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  const onScroll = (offsetY: number) => {
    setIsScrolled(offsetY > 0);
    if (!titleShouldAnimate || headerContentHeight <= 0) return;
    const scrolledFraction = offsetY / headerContentHeight;
    if (scrolledFraction < 0.5) {
      setTextOpacity(0);
    } else {
      setTextOpacity(Math.min((scrolledFraction - 0.5) * 2, 1));
    }
  };

  return {
    onHeaderContentLayout,
    onScroll,
    textOpacity: titleShouldAnimate ? textOpacity : 1,
    isScrolled,
  };
};
