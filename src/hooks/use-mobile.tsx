import * as React from 'react';

const MOBILE_BREAKPOINT = 768;
const DESKTOP_BREAKPOINT = 997;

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

const isMobileWidth = (width: number) => width < MOBILE_BREAKPOINT;
const isTabletWidth = (width: number) => width >= MOBILE_BREAKPOINT && width < DESKTOP_BREAKPOINT;

export function useIsMobile() {
  return useViewportMatch(isMobileWidth, `(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
}

export function useIsTablet() {
  return useViewportMatch(
    isTabletWidth,
    `(min-width: ${MOBILE_BREAKPOINT}px) and (max-width: ${DESKTOP_BREAKPOINT - 1}px)`
  );
}
