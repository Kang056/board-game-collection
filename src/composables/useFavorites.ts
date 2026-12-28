import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { BOARD_GAMES } from '@/data/games';
import type { BoardGame } from '@/types/game';
import {
  filterFavoriteGames,
  parseFavoriteIds,
  serializeFavoriteIds,
  toggleFavoriteId,
} from '@/utils/favorites';

const FAVORITES_STORAGE_KEY = 'tree-of-life-library:favorites:v1';
const VALID_GAME_IDS: ReadonlySet<number> = new Set(BOARD_GAMES.map((game) => game.id));

function readStoredFavorites(): number[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    return parseFavoriteIds(window.localStorage.getItem(FAVORITES_STORAGE_KEY), VALID_GAME_IDS);
  } catch {
    return [];
  }
}

function writeStoredFavorites(ids: readonly number[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, serializeFavoriteIds(ids));
  } catch {
    // 瀏覽器隱私模式或儲存空間不足時靜默降級為記憶體狀態
  }
}

const favoriteIdsState = ref<readonly number[]>(readStoredFavorites());

/**
 * Layer 2：全站共用的桌遊收藏清單狀態管理（localStorage 持久化與跨分頁同步）
 */
export function useFavorites() {
  const favoriteIdSet = computed<ReadonlySet<number>>(() => new Set(favoriteIdsState.value));

  const favoriteCount = computed<number>(() => favoriteIdsState.value.length);

  const favoriteGames = computed<readonly BoardGame[]>(() =>
    filterFavoriteGames(BOARD_GAMES, favoriteIdSet.value),
  );

  const isFavorite = (gameId: number): boolean => favoriteIdSet.value.has(gameId);

  const toggleFavorite = (gameId: number): void => {
    if (!VALID_GAME_IDS.has(gameId)) {
      return;
    }
    const nextIds = toggleFavoriteId(favoriteIdsState.value, gameId);
    favoriteIdsState.value = nextIds;
    writeStoredFavorites(nextIds);
  };

  const clearFavorites = (): void => {
    if (favoriteIdsState.value.length === 0) {
      return;
    }
    favoriteIdsState.value = [];
    writeStoredFavorites([]);
  };

  const handleStorageSync = (event: StorageEvent): void => {
    if (event.key !== FAVORITES_STORAGE_KEY) {
      return;
    }
    favoriteIdsState.value = parseFavoriteIds(event.newValue, VALID_GAME_IDS);
  };

  onMounted(() => {
    favoriteIdsState.value = readStoredFavorites();
    window.addEventListener('storage', handleStorageSync);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('storage', handleStorageSync);
  });

  return {
    favoriteIds: favoriteIdsState,
    favoriteIdSet,
    favoriteCount,
    favoriteGames,
    isFavorite,
    toggleFavorite,
    clearFavorites,
  };
}
