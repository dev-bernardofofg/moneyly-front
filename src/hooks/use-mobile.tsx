import * as React from 'react';

const SM_BREAKPOINT = 640;
const MOBILE_BREAKPOINT = 768;
const DESKTOP_BREAKPOINT = 997;
const LG_BREAKPOINT = 1024;
const XL_BREAKPOINT = 1280;

const useViewportMatch = (matches: (width: number) => boolean, query: string) => {
  const [value, setValue] = React.useState<boolean>(() =>
    typeof window !== 'undefined' ? matches(window.innerWidth) : false
  );

  React.useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setValue(matches(window.innerWidth));
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [matches, query]);

  return value;
};

const isBelowSmWidth = (width: number) => width < SM_BREAKPOINT;
const isMobileWidth = (width: number) => width < MOBILE_BREAKPOINT;
const isTabletWidth = (width: number) => width >= MOBILE_BREAKPOINT && width < DESKTOP_BREAKPOINT;
const isBelowLgWidth = (width: number) => width < LG_BREAKPOINT;
const isBelowXlWidth = (width: number) => width < XL_BREAKPOINT;

export function useIsBelowSm() {
  return useViewportMatch(isBelowSmWidth, `(max-width: ${SM_BREAKPOINT - 1}px)`);
}

export function useIsMobile() {
  return useViewportMatch(isMobileWidth, `(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
}

export function useIsTablet() {
  return useViewportMatch(
    isTabletWidth,
    `(min-width: ${MOBILE_BREAKPOINT}px) and (max-width: ${DESKTOP_BREAKPOINT - 1}px)`
  );
}

export function useIsBelowLg() {
  return useViewportMatch(isBelowLgWidth, `(max-width: ${LG_BREAKPOINT - 1}px)`);
}

export function useIsBelowXl() {
  return useViewportMatch(isBelowXlWidth, `(max-width: ${XL_BREAKPOINT - 1}px)`);
}
