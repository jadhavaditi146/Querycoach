import { createContext, useContext } from 'react';

export const StudentContext = createContext(null);

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) {
    throw new Error('useStudent must be used inside StudentProvider');
  }
  return ctx;
}
