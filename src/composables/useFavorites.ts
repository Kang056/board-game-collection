import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { BOARD_GAMES } from '@/data/games';
import type { BoardGame } from '@/types/game';
import {
  buildFavoritesExportFilename,
  buildFavoritesExportPayload,
  filterFavoriteGames,
  mergeFavoritesOverwrite,
  parseFavoriteIds,
  parseImportedFavoritesJson,
  serializeFavoriteIds,
  serializeFavoritesExport,
  toggleFavoriteId,
} from '@/utils/favorites';

/** 匯出收藏清單 JSON 之結果型別 */
interface ExportFavoritesJsonResult {
  /** 建議下載檔名 */
  readonly filename: string;
  /** 格式化後之 JSON 字串 */
  readonly content: string;
  /** 匯出之收藏桌遊數量 */
  readonly count: number;
}

/** 匯入收藏清單 JSON 之結果型別 */
type ImportFavoritesJsonResult =
  | {
      readonly ok: true;
      readonly importedCount: number;
      readonly addedCount: number;
      readonly overwrittenCount: number;
      readonly totalCount: number;
    }
  | { readonly ok: false; readonly error: string };

/** localStorage 儲存鍵名（附版本號以便未來結構演進） */
const FAVORITES_STORAGE_KEY = 'tree-of-life-library:favorites:v1';
/** 館藏合法 BGG ID 集合（讀取本機資料時用於自動剔除過期或非法 ID） */
const VALID_GAME_IDS: ReadonlySet<number> = new Set(BOARD_GAMES.map((game) => game.id));

/** 自瀏覽器 localStorage 安全讀取已收藏之桌遊 ID 陣列 */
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

/** 將收藏桌遊 ID 清單寫回 localStorage，無權限或滿載時安全降級 */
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

/** 模組單例響應式狀態，讓導覽列徽章、各頁卡片與彈窗收藏狀態即時同步 */
const favoriteIdsState = ref<readonly number[]>(readStoredFavorites());

/**
 * Layer 2：全站共用的桌遊收藏清單狀態管理（localStorage 持久化與跨分頁同步）
 */
export function useFavorites() {
  /** 已收藏 ID 的 O(1) 查詢集合 */
  const favoriteIdSet = computed<ReadonlySet<number>>(() => new Set(favoriteIdsState.value));

  /** 已收藏桌遊總數 */
  const favoriteCount = computed<number>(() => favoriteIdsState.value.length);

  /** 已收藏之完整桌遊物件清單 */
  const favoriteGames = computed<readonly BoardGame[]>(() =>
    filterFavoriteGames(BOARD_GAMES, favoriteIdSet.value),
  );

  /** 查詢指定 BGG ID 是否位於收藏清單中 */
  const isFavorite = (gameId: number): boolean => favoriteIdSet.value.has(gameId);

  /** 切換指定桌遊之收藏狀態並立即持久化至 localStorage */
  const toggleFavorite = (gameId: number): void => {
    if (!VALID_GAME_IDS.has(gameId)) {
      return;
    }
    const nextIds = toggleFavoriteId(favoriteIdsState.value, gameId);
    favoriteIdsState.value = nextIds;
    writeStoredFavorites(nextIds);
  };

  /** 清空全部本機收藏紀錄 */
  const clearFavorites = (): void => {
    if (favoriteIdsState.value.length === 0) {
      return;
    }
    favoriteIdsState.value = [];
    writeStoredFavorites([]);
  };

  /** 匯出目前收藏清單為 JSON 檔案內容 */
  const exportFavoritesJson = (now: Date = new Date()): ExportFavoritesJsonResult => {
    const payload = buildFavoritesExportPayload(favoriteGames.value, now.toISOString());
    return {
      filename: buildFavoritesExportFilename(now),
      content: serializeFavoritesExport(payload),
      count: payload.gameIds.length,
    };
  };

  /** 自 JSON 字串匯入收藏清單（遇到相同項目直接覆蓋並持久化至 localStorage） */
  const importFavoritesFromJson = (rawJson: string): ImportFavoritesJsonResult => {
    const parsed = parseImportedFavoritesJson(rawJson, VALID_GAME_IDS);
    if (!parsed.ok) {
      return parsed;
    }
    const { mergedIds, addedCount, overwrittenCount } = mergeFavoritesOverwrite(
      favoriteIdsState.value,
      parsed.gameIds,
    );
    favoriteIdsState.value = mergedIds;
    writeStoredFavorites(mergedIds);
    return {
      ok: true,
      importedCount: parsed.gameIds.length,
      addedCount,
      overwrittenCount,
      totalCount: mergedIds.length,
    };
  };

  /** 監聽其他瀏覽器分頁的 localStorage 變更以即時同步收藏清單 */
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
    exportFavoritesJson,
    importFavoritesFromJson,
  };
}
