import { useSyncExternalStore } from 'react';
import { player } from './Player';

export const usePlayer = () => useSyncExternalStore(player.subscribe, player.snapshot);
