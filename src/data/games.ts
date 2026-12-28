import rawGames from './games.json';
import type { BoardGame } from '@/types/game';

/**
 * Layer 1：唯讀桌遊收藏資料庫
 * 嚴禁於 components/ 直接匯入本檔案，一律經由 composables/ 注入至 views/
 */
export const BOARD_GAMES: readonly BoardGame[] = rawGames as readonly BoardGame[];

/** 本次總覽最後更新日期（台北） */
export const COLLECTION_LAST_UPDATED = '2026-12-28';
