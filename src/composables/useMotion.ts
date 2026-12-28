import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue';

gsap.registerPlugin(ScrollTrigger);

function isReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Layer 2：GSAP ScrollTrigger 捲動批次進場動效
 * 支援動態清單（排序／篩選／切換檢視）自動重置與刷新，確保卡片絕不殘留 opacity: 0
 */
export function useStaggerEntrance(
  containerRef: Ref<HTMLElement | null>,
  selector = '[data-animate]',
  refreshKey?: () => unknown,
) {
  let ctx: gsap.Context | null = null;

  const setupAnimations = (isRefresh = false) => {
    ctx?.revert();
    ctx = null;

    const container = containerRef.value;
    if (!container) {
      return;
    }

    const targets = Array.from(container.querySelectorAll<HTMLElement>(selector));
    if (targets.length === 0) {
      return;
    }

    // 確保先清除任何殘留之 inline opacity / transform，避免動態重排後出現隱形卡片
    gsap.set(targets, { clearProps: 'opacity,transform' });

    if (isReducedMotion()) {
      return;
    }

    ctx = gsap.context(() => {
      // 清單因排序、搜尋、篩選或切換檢視而更新時：絕不將卡片鎖定為 opacity: 0，
      // 所有卡片立即可見，僅對前方卡片執行俐落微幅上浮回饋動畫
      if (isRefresh) {
        const leadingTargets = targets.slice(0, 6);
        gsap.fromTo(
          leadingTargets,
          { opacity: 0.7, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.26,
            stagger: 0.025,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          },
        );
        ScrollTrigger.refresh();
        return;
      }

      const viewportThreshold = window.innerHeight * 0.98;
      const visibleTargets: HTMLElement[] = [];
      const belowFoldTargets: HTMLElement[] = [];

      for (const el of targets) {
        const rect = el.getBoundingClientRect();
        if (rect.top < viewportThreshold) {
          visibleTargets.push(el);
        } else {
          belowFoldTargets.push(el);
        }
      }

      // 初次載入時，視窗內元素立即淡入顯現
      if (visibleTargets.length > 0) {
        gsap.fromTo(
          visibleTargets,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.48,
            stagger: 0.05,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
        );
      }

      // 初次載入時，位於視窗下方的元素隨捲動批次上浮淡入
      if (belowFoldTargets.length > 0) {
        gsap.set(belowFoldTargets, { opacity: 0, y: 24 });

        const revealBatch = (batch: Element[]) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.48,
            stagger: 0.05,
            ease: 'power3.out',
            overwrite: 'auto',
            clearProps: 'transform,opacity',
          });
        };

        ScrollTrigger.batch(belowFoldTargets, {
          start: 'top 96%',
          once: true,
          onEnter: revealBatch,
          onEnterBack: revealBatch,
        });
      }

      ScrollTrigger.refresh();
    }, container);
  };

  onMounted(() => {
    setupAnimations(false);
  });

  if (refreshKey) {
    watch(refreshKey, async () => {
      await nextTick();
      setupAnimations(true);
    });
  }

  onBeforeUnmount(() => {
    ctx?.revert();
    ctx = null;
  });
}

interface ParallaxLayerController {
  readonly moveX: gsap.QuickToFunc;
  readonly moveY: gsap.QuickToFunc;
  readonly rotateZ: gsap.QuickToFunc;
  readonly scaleTo: gsap.QuickToFunc | null;
  readonly rangeX: number;
  readonly rangeY: number;
  readonly rangeRotate: number;
  readonly rangeScale: number;
}

interface SpotlightController {
  readonly moveX: gsap.QuickToFunc;
  readonly moveY: gsap.QuickToFunc;
  readonly fadeTo: gsap.QuickToFunc;
}

/**
 * Layer 2：多圖層（8–10 層）生命樹桌遊圖書館 GSAP 滑鼠立體視差與探燈光影引擎
 * 使用 gsap.quickTo 驅動各層獨立 X/Y/旋轉/微縮放位移與滑鼠提燈光暈，避免與子層 CSS 動畫衝突
 */
export function useMultiLayerHeroMotion(stageRef: Ref<HTMLElement | null>) {
  let ctx: gsap.Context | null = null;
  let controllers: ParallaxLayerController[] = [];
  let spotlight: SpotlightController | null = null;

  const handlePointerMove = (event: MouseEvent) => {
    if (isReducedMotion() || controllers.length === 0) {
      return;
    }
    const stage = stageRef.value;
    if (!stage) {
      return;
    }

    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    // 歸一化座標至 [-1, 1]，滑鼠上下左右移動皆精準對應各層景深位移
    const normX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const normY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    const radialIntensity = Math.min(1, Math.hypot(normX, normY) * 0.72);

    for (const layer of controllers) {
      layer.moveX(normX * layer.rangeX);
      layer.moveY(normY * layer.rangeY);
      if (layer.rangeRotate !== 0) {
        layer.rotateZ(normX * layer.rangeRotate - normY * (layer.rangeRotate * 0.35));
      }
      if (layer.scaleTo && layer.rangeScale !== 0) {
        layer.scaleTo(1 + radialIntensity * layer.rangeScale);
      }
    }

    if (spotlight) {
      spotlight.moveX(event.clientX - rect.left);
      spotlight.moveY(event.clientY - rect.top);
      spotlight.fadeTo(0.85);
    }
  };

  const handlePointerLeave = () => {
    if (isReducedMotion() || controllers.length === 0) {
      return;
    }
    for (const layer of controllers) {
      layer.moveX(0);
      layer.moveY(0);
      if (layer.rangeRotate !== 0) {
        layer.rotateZ(0);
      }
      if (layer.scaleTo && layer.rangeScale !== 0) {
        layer.scaleTo(1);
      }
    }
    if (spotlight) {
      spotlight.fadeTo(0);
    }
  };

  onMounted(() => {
    const stage = stageRef.value;
    if (!stage || isReducedMotion()) {
      return;
    }

    ctx = gsap.context(() => {
      const layerEls = Array.from(stage.querySelectorAll<HTMLElement>('[data-parallax-layer]'));
      controllers = layerEls.map((el) => {
        const rangeX = Number(el.dataset.parallaxX ?? '24');
        const rangeY = Number(el.dataset.parallaxY ?? '16');
        const rangeRotate = Number(el.dataset.parallaxRotate ?? '0');
        const rangeScale = Number(el.dataset.parallaxScale ?? '0');
        const duration = Number(el.dataset.parallaxDuration ?? '0.65');

        return {
          moveX: gsap.quickTo(el, 'x', { duration, ease: 'power3.out' }),
          moveY: gsap.quickTo(el, 'y', { duration, ease: 'power3.out' }),
          rotateZ: gsap.quickTo(el, 'rotation', { duration: duration + 0.12, ease: 'power3.out' }),
          scaleTo:
            rangeScale !== 0
              ? gsap.quickTo(el, 'scale', { duration: duration + 0.15, ease: 'power3.out' })
              : null,
          rangeX,
          rangeY,
          rangeRotate,
          rangeScale,
        };
      });

      const spotlightEl = stage.querySelector<HTMLElement>('[data-hero-spotlight]');
      if (spotlightEl) {
        gsap.set(spotlightEl, { xPercent: -50, yPercent: -50, opacity: 0 });
        spotlight = {
          moveX: gsap.quickTo(spotlightEl, 'x', { duration: 0.42, ease: 'power3.out' }),
          moveY: gsap.quickTo(spotlightEl, 'y', { duration: 0.42, ease: 'power3.out' }),
          fadeTo: gsap.quickTo(spotlightEl, 'opacity', { duration: 0.38, ease: 'power2.out' }),
        };
      }

      // 開場多圖層景深進場 Timeline
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('[data-parallax-layer]', {
        opacity: 0,
        scale: 1.07,
        duration: 0.95,
        stagger: 0.055,
        clearProps: 'opacity,scale',
      })
        .from('[data-hero-title]', { opacity: 0, y: 24, duration: 0.6 }, '-=0.6')
        .from('[data-hero-copy]', { opacity: 0, y: 16, duration: 0.48 }, '-=0.38')
        .from('[data-hero-cta]', { opacity: 0, y: 14, stagger: 0.08, duration: 0.42 }, '-=0.32')
        .from('[data-hero-stat]', { opacity: 0, y: 12, stagger: 0.06, duration: 0.38 }, '-=0.25');
    }, stage);
  });

  onBeforeUnmount(() => {
    controllers = [];
    spotlight = null;
    ctx?.revert();
    ctx = null;
  });

  return {
    handlePointerMove,
    handlePointerLeave,
  };
}

/**
 * Layer 2：全站按鈕 GSAP 磁吸與彈性按壓互動（事件委派）
 * 自動覆蓋所有 <button> 與 [data-gsap-btn] 導覽連結，並尊重 prefers-reduced-motion
 */
export function useGsapButtonInteractions() {
  const selector = 'button:not(:disabled), a[data-gsap-btn]';
  let activeEl: HTMLElement | null = null;

  const findTarget = (node: EventTarget | null): HTMLElement | null => {
    if (!(node instanceof Element)) {
      return null;
    }
    const matched = node.closest<HTMLElement>(selector);
    return matched;
  };

  const resetEl = (el: HTMLElement) => {
    gsap.to(el, {
      x: 0,
      y: 0,
      scale: 1,
      duration: 0.55,
      ease: 'elastic.out(1, 0.55)',
      overwrite: 'auto',
    });
  };

  const handlePointerOver = (event: PointerEvent) => {
    if (isReducedMotion() || event.pointerType === 'touch') {
      return;
    }
    const target = findTarget(event.target);
    if (!target || target === activeEl) {
      return;
    }
    if (activeEl) {
      resetEl(activeEl);
    }
    activeEl = target;
    gsap.to(target, {
      scale: 1.035,
      duration: 0.24,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (isReducedMotion() || event.pointerType === 'touch' || !activeEl) {
      return;
    }
    if (!activeEl.contains(event.target as Node)) {
      resetEl(activeEl);
      activeEl = null;
      return;
    }
    const rect = activeEl.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width - 0.5;
    const relY = (event.clientY - rect.top) / rect.height - 0.5;
    gsap.to(activeEl, {
      x: relX * 8,
      y: relY * 5,
      duration: 0.25,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handlePointerOut = (event: PointerEvent) => {
    if (!activeEl) {
      return;
    }
    const next = event.relatedTarget;
    if (next instanceof Node && activeEl.contains(next)) {
      return;
    }
    resetEl(activeEl);
    activeEl = null;
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (isReducedMotion()) {
      return;
    }
    const target = findTarget(event.target);
    if (!target) {
      return;
    }
    gsap.to(target, {
      scale: 0.96,
      duration: 0.12,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handlePointerUp = (event: PointerEvent) => {
    if (isReducedMotion()) {
      return;
    }
    const target = findTarget(event.target);
    if (!target) {
      return;
    }
    gsap.to(target, {
      scale: target === activeEl ? 1.03 : 1,
      duration: 0.3,
      ease: 'back.out(2)',
      overwrite: 'auto',
    });
  };

  onMounted(() => {
    document.addEventListener('pointerover', handlePointerOver, { passive: true });
    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerout', handlePointerOut, { passive: true });
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('pointerup', handlePointerUp, { passive: true });
  });

  onBeforeUnmount(() => {
    document.removeEventListener('pointerover', handlePointerOver);
    document.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('pointerout', handlePointerOut);
    document.removeEventListener('pointerdown', handlePointerDown);
    document.removeEventListener('pointerup', handlePointerUp);
    if (activeEl) {
      gsap.killTweensOf(activeEl);
      activeEl = null;
    }
  });
}
