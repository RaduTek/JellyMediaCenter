import { useSyncExternalStore } from 'react';
import { getSession, onSession } from '../api/session';

export const useSession = () => useSyncExternalStore(onSession, getSession);
