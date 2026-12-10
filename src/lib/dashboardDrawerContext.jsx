import React, { createContext, useContext, useState } from 'react';

const DashboardDrawerContext = createContext({
  drawerConfig: null,
  setDrawerConfig: () => {},
});

export function DashboardDrawerProvider({ children }) {
  const [drawerConfig, setDrawerConfig] = useState(null);
  return (
    <DashboardDrawerContext.Provider value={{ drawerConfig, setDrawerConfig }}>
      {children}
    </DashboardDrawerContext.Provider>
  );
}

export function useDashboardDrawer() {
  return useContext(DashboardDrawerContext);
}
