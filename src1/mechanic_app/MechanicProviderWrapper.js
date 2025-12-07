import React from 'react';
import { MechanicProvider } from './(mechanic)/context/mechanicContext';

export function WithMechanicProvider({ children }) {
  return <MechanicProvider>{children}</MechanicProvider>;
}


