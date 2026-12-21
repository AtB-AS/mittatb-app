import {useState} from 'react';
import {useLayout} from '@atb/utils/use-layout';

export const useScrollTitleOpacity = (animateTitle: boolean) => {
  const {onLayout: onHeaderContentLayout, height: headerContentHeight} =
    useLayout();
  const [textOpacity, setTextOpacity] = useState(animateTitle ? 0 : 1);
  const [isScrolled, setIsScrolled] = useState(false);

  const onScroll = (offsetY: number) => {
    setIsScrolled(offsetY > 0);
    if (!animateTitle || headerContentHeight <= 0) return;
    const scrolledFraction = offsetY / headerContentHeight;
    if (scrolledFraction < 0.5) {
      setTextOpacity(0);
    } else {
      setTextOpacity(Math.min((scrolledFraction - 0.5) * 2, 1));
    }
  };

  return {onHeaderContentLayout, onScroll, textOpacity, isScrolled};
};
