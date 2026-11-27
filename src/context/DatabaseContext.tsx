import type { ReactNode } from 'react';
import { DatabaseContext, useDatabaseState } from './databaseState';

export const DatabaseProvider = ({ children }: { children: ReactNode }) => (
  <DatabaseContext.Provider value={useDatabaseState()}>{children}</DatabaseContext.Provider>
);
