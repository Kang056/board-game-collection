<script setup lang="ts">
import { ref, watch } from 'vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import BaseEmptyState from '@/components/ui/BaseEmptyState.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import type { BoardGame } from '@/types/game';
import type { SecondHandBundle, SecondHandPricingConfig } from '@/types/secondHand';
import { formatPriceTWD } from '@/utils/formatters';

/**
 * 添加至二手組合彈窗（R3）
 * 統一掛載於 SecondHandView，避免自訂清單檢視中取消勾選該清單導致列卸載時干擾 overlayLock。
 */
const props = defineProps<{
  /** 是否顯示彈窗 */
  open: boolean;
  /** 目標桌遊完整資料 */
  game: BoardGame | null;
  /** 當下預備帶入新勾選清單之折扣與二手價設定 */
  draftConfig: SecondHandPricingConfig | null;
  /** 所有已建立之二手組合清單 */
  bundles: readonly SecondHandBundle[];
  /** 開啟時該桌遊原本已加入的清單 ID 列表 */
  initialSelectedBundleIds: readonly string[];
}>();

const emit = defineEmits<{
  /** 關閉彈窗 */
  close: [];
  /** 確認套用清單勾選結果 */
  confirm: [
    payload: {
      readonly gameId: number;
      readonly selectedBundleIds: ReadonlySet<string>;
      readonly draftConfig: SecondHandPricingConfig;
    },
  ];
}>();

const selectedIds = ref<Set<string>>(new Set());

/** 每次開啟彈窗或切換目標桌遊時，自動初始化勾選狀態 */
watch(
  [() => props.open, () => props.game?.id, () => props.initialSelectedBundleIds],
  ([isOpen]) => {
    if (isOpen) {
      selectedIds.value = new Set(props.initialSelectedBundleIds);
    }
  },
  { immediate: true },
);

/** 切換單一清單核取狀態 */
const toggleBundle = (bundleId: string): void => {
  const next = new Set(selectedIds.value);
  if (next.has(bundleId)) {
    next.delete(bundleId);
  } else {
    next.add(bundleId);
  }
  selectedIds.value = next;
};

/** 確認套用組合歸屬變更 */
const handleConfirm = (): void => {
  if (!props.game || !props.draftConfig) {
    emit('close');
    return;
  }
  emit('confirm', {
    gameId: props.game.id,
    selectedBundleIds: new Set(selectedIds.value),
    draftConfig: props.draftConfig,
  });
};
</script>

<template>
  <BaseModal :open="open" title="添加至二手組合" max-width="max-w-lg" @close="emit('close')">
    <div v-if="game && draftConfig" class="space-y-4">
      <div class="ds-panel-subtle space-y-1 px-4 py-3">
        <p class="text-text-primary font-serif text-base font-bold">
          #{{ game.index }} {{ game.cn }}
        </p>
        <p class="text-text-secondary text-xs tabular-nums">
          當下設定將帶入新勾選清單：折扣 {{ draftConfig.discountPercent }}% ／ 二手價
          {{ formatPriceTWD(draftConfig.secondHandPrice) }}
        </p>
      </div>

      <template v-if="bundles.length === 0">
        <BaseEmptyState
          title="目前尚未建立任何二手組合清單"
          description="目前尚未建立任何二手組合清單，請先點擊篩選列的建立按鈕建立清單。"
        />
        <div class="flex justify-end">
          <BaseButton variant="default" class="min-h-10" @click="emit('close')">關閉</BaseButton>
        </div>
      </template>

      <template v-else>
        <div class="max-h-72 space-y-1.5 overflow-y-auto overscroll-contain pr-1">
          <label
            v-for="bundle in bundles"
            :key="bundle.id"
            class="ds-multiselect-option border-border-default bg-surface-subtle/80 border"
          >
            <input
              type="checkbox"
              data-testid="assign-bundle-checkbox"
              :value="bundle.id"
              :checked="selectedIds.has(bundle.id)"
              class="accent-accent-primary h-4 w-4 shrink-0"
              @change="toggleBundle(bundle.id)"
            />
            <span class="min-w-0 flex-1 truncate font-medium">{{ bundle.name }}</span>
            <span class="text-text-muted shrink-0 text-xs tabular-nums">
              （{{ bundle.items.length }} 款）
            </span>
          </label>
        </div>

        <div class="border-border-default flex items-center justify-end gap-2 border-t pt-4">
          <BaseButton variant="ghost" class="min-h-10" @click="emit('close')">取消</BaseButton>
          <BaseButton
            variant="primary"
            data-testid="assign-bundle-confirm-btn"
            class="min-h-10"
            @click="handleConfirm"
          >
            確認
          </BaseButton>
        </div>
      </template>
    </div>
  </BaseModal>
</template>
