import type { BoardGame, PlayerRange } from '@/types/game';

/** BGG 排名類別對照表 */
export const RANK_TYPE_LABELS: Readonly<Record<string, string>> = {
  Overall: '總排名',
  Strategy: '策略',
  Thematic: '主題',
  Family: '家庭',
  Party: '派對',
  "Children's": '兒童',
  Abstracts: '抽象',
  Customizable: '可客製',
};

/**
 * 格式化數字，空值降級為「待核實」
 */
export function formatNumber(value: number | null | undefined, decimals = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '待核實';
  }
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * 格式化台幣價格（NT$X,XXX）
 */
export function formatPriceTWD(value: number | null | undefined, fallback = '套組計價'): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return fallback;
  }
  return `NT$${formatNumber(value, 0)}`;
}

/**
 * 格式化數值範圍（相同顯示單一數字，不同以 en-dash 連接）
 */
export function formatRange(min: number, max: number): string {
  return min === max ? String(min) : `${min}–${max}`;
}

/**
 * 格式化社群人數投票（最佳／推薦人數）
 */
export function formatPlayerPoll(ranges: readonly PlayerRange[]): string {
  if (ranges.length === 0) {
    return '尚無資料';
  }
  return ranges
    .map((item) => (item.max === null ? `${item.min}+` : formatRange(item.min, item.max)))
    .join('、');
}

/**
 * 取得遊戲的 BGG 總排名數值（無有效排名回傳 0）
 */
export function getOverallRank(game: BoardGame): number {
  const overall = game.ranks.find((entry) => entry.name === 'Overall');
  return overall?.rank ?? 0;
}

/**
 * 格式化 BGG 總排名顯示文字
 */
export function formatOverallRank(game: BoardGame): string {
  const rank = getOverallRank(game);
  if (rank <= 0) {
    return '無有效排名';
  }
  return `#${formatNumber(rank)}${game.rankSource ? '（一般版）' : ''}`;
}

/**
 * 格式化單項排名名稱（英文轉繁中）
 */
export function getRankLabel(name: string): string {
  return RANK_TYPE_LABELS[name] ?? name;
}

/**
 * 解析靜態資源路徑（自動結合 Vite BASE_URL）
 */
export function resolveAssetUrl(relativePath: string): string {
  if (/^(https?:|data:|\/)/i.test(relativePath)) {
    return relativePath;
  }
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${relativePath}`;
}
