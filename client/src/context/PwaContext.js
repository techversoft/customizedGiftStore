'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

const PwaContext = createContext({ isPwa: false });

export function PwaProvider({ children }) {
  const [isPwa, setIsPwa] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const checkStandalone = () => {
        const isStandaloneMedia = window.matchMedia('(display-mode: standalone)').matches;
        const isIOSStandalone = !!window.navigator.standalone;
        setIsPwa(isStandaloneMedia || isIOSStandalone);
      };

      checkStandalone();

      // Listen for display mode changes (e.g. dynamic launch states)
      const mediaQuery = window.matchMedia('(display-mode: standalone)');
      const handler = (e) => setIsPwa(e.matches || !!window.navigator.standalone);
      
      if (mediaQuery.addEventListener) {
        mediaQuery.addEventListener('change', handler);
      } else {
        mediaQuery.addListener(handler);
      }

      return () => {
        if (mediaQuery.removeEventListener) {
          mediaQuery.removeEventListener('change', handler);
        } else {
          mediaQuery.removeListener(handler);
        }
      };
    }
  }, []);

  return (
    <PwaContext.Provider value={{ isPwa }}>
      {children}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  return useContext(PwaContext);
}
