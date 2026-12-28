import gsap from 'gsap';
import { onBeforeUnmount, onMounted, type Ref } from 'vue';

/**
 * Layer 2：GSAP 進場動效 Composable
 * 嚴格尊重 prefers-reduced-motion: reduce 無障礙設定，並於卸載時自動清理
 */
export function useStaggerEntrance(
  containerRef: Ref<HTMLElement | null>,
  selector = '[data-animate]',
) {
  let ctx: gsap.Context | null = null;

  onMounted(() => {
    const container = containerRef.value;
    if (!container) {
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      return;
    }

    ctx = gsap.context(() => {
      const targets = container.querySelectorAll(selector);
      if (targets.length === 0) {
        return;
      }
      gsap.from(targets, {
        opacity: 0,
        y: 14,
        duration: 0.42,
        stagger: 0.04,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, container);
  });

  onBeforeUnmount(() => {
    ctx?.revert();
    ctx = null;
  });
}
