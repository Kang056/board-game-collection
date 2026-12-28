import { describe, expect, it } from 'vitest';
import { BOARD_GAMES, COLLECTION_LAST_UPDATED } from '@/data/games';
import {
  computeRatingDistribution,
  computeTypeDistribution,
  computeWeightDistribution,
} from '@/utils/collectionStats';
import { buildCollectionCsv, CSV_HEADERS } from '@/utils/csvExporter';
import {
  formatNumber,
  formatOverallRank,
  formatPlayerPoll,
  formatPriceTWD,
  formatRange,
  getRankLabel,
} from '@/utils/formatters';

describe('CSV 匯出、統計引擎與格式化契約（csv-and-stats）', () => {
  it('CSV 匯出包含 UTF-8 BOM、51 欄標準標頭與正確資料列數', () => {
    expect(CSV_HEADERS.length).toBe(51);
    const sample = BOARD_GAMES.slice(0, 3);
    const csv = buildCollectionCsv(sample, COLLECTION_LAST_UPDATED);

    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines.length).toBe(4);
    expect(lines[0]).toContain('"中文名稱","英文名稱"');
    expect(lines[1]).toContain('漫威傳奇再起');
  });

  it('統計分布桶加總與總款數一致', () => {
    const weightBuckets = computeWeightDistribution(BOARD_GAMES);
    const weightTotal = weightBuckets.reduce((acc, b) => acc + b.count, 0);
    expect(weightTotal).toBe(BOARD_GAMES.length);

    const ratingBuckets = computeRatingDistribution(BOARD_GAMES);
    const ratingTotal = ratingBuckets.reduce((acc, b) => acc + b.count, 0);
    expect(ratingTotal).toBe(BOARD_GAMES.length);

    const typeBuckets = computeTypeDistribution(BOARD_GAMES, 5);
    expect(typeBuckets.length).toBe(5);
    expect((typeBuckets[0]?.count ?? 0) >= (typeBuckets[1]?.count ?? 0)).toBe(true);
  });

  it('格式化函式能妥善處理數值、範圍、空值與排名標籤', () => {
    expect(formatNumber(null)).toBe('待核實');
    expect(formatNumber(8.104, 1)).toBe('8.1');
    expect(formatPriceTWD(1607)).toBe('NT$1,607');
    expect(formatPriceTWD(null)).toBe('套組計價');
    expect(formatRange(2, 2)).toBe('2');
    expect(formatRange(1, 4)).toBe('1–4');
    expect(formatPlayerPoll([])).toBe('尚無資料');
    expect(formatPlayerPoll([{ min: 3, max: null }])).toBe('3+');
    expect(getRankLabel('Strategy')).toBe('策略');
    expect(getRankLabel('Unknown')).toBe('Unknown');

    const first = BOARD_GAMES[0];
    if (first) {
      expect(formatOverallRank(first)).toContain('#');
    }
  });
});
