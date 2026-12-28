import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onBeforeUnmount, onMounted, type Ref } from 'vue';

gsap.registerPlugin(ScrollTrigger);

function isReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Layer 2：GSAP ScrollTrigger 捲動批次進場動效
 * 頁面滑動時讓元件以流暢上浮淡入呈現，並於元件卸載時徹底清理 ScrollTrigger
 */
export function useStaggerEntrance(
  containerRef: Ref<HTMLElement | null>,
  selector = '[data-animate]',
) {
  let ctx: gsap.Context | null = null;

  onMounted(() => {
    const container = containerRef.value;
    if (!container || isReducedMotion()) {
      return;
    }

    ctx = gsap.context(() => {
      const targets = Array.from(container.querySelectorAll<HTMLElement>(selector));
      if (targets.length === 0) {
        return;
      }

      gsap.set(targets, { opacity: 0, y: 24 });

      ScrollTrigger.batch(targets, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });
        },
      });

      ScrollTrigger.refresh();
    }, container);
  });

  onBeforeUnmount(() => {
    ctx?.revert();
    ctx = null;
  });
}

interface ParallaxLayerController {
  readonly moveX: gsap.QuickToFunc;
  readonly moveY: gsap.QuickToFunc;
  readonly rotateZ: gsap.QuickToFunc;
  readonly rangeX: number;
  readonly rangeY: number;
  readonly rangeRotate: number;
}

/**
 * Layer 2：多圖層（5–10 層）桌遊圖書館 GSAP 滑鼠上下左右視差引擎
 * 使用 gsap.quickTo 驅動各層獨立 X/Y/旋轉位移，避免與子層 CSS 動畫衝突
 */
export function useMultiLayerHeroMotion(stageRef: Ref<HTMLElement | null>) {
  let ctx: gsap.Context | null = null;
  let controllers: ParallaxLayerController[] = [];

  const handlePointerMove = (event: MouseEvent) => {
    if (isReducedMotion() || controllers.length === 0) {
      return;
    }
    const stage = stageRef.value;
    if (!stage) {
      return;
    }

    const rect = stage.getBoundingClientRect();
    // 歸一化座標至 [-1, 1]，滑鼠上下左右移動皆精準對應各層位移
    const normX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const normY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

    for (const layer of controllers) {
      layer.moveX(normX * layer.rangeX);
      layer.moveY(normY * layer.rangeY);
      if (layer.rangeRotate !== 0) {
        layer.rotateZ(normX * layer.rangeRotate);
      }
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
        const duration = Number(el.dataset.parallaxDuration ?? '0.65');

        return {
          moveX: gsap.quickTo(el, 'x', { duration, ease: 'power3.out' }),
          moveY: gsap.quickTo(el, 'y', { duration, ease: 'power3.out' }),
          rotateZ: gsap.quickTo(el, 'rotation', { duration: duration + 0.1, ease: 'power3.out' }),
          rangeX,
          rangeY,
          rangeRotate,
        };
      });

      // 開場多圖層景深進場 Timeline
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('[data-parallax-layer]', {
        opacity: 0,
        scale: 1.06,
        duration: 0.9,
        stagger: 0.07,
        clearProps: 'opacity,scale',
      })
        .from('[data-hero-badge]', { opacity: 0, y: -14, duration: 0.45 }, '-=0.6')
        .from('[data-hero-title]', { opacity: 0, y: 24, duration: 0.6 }, '-=0.35')
        .from('[data-hero-copy]', { opacity: 0, y: 16, duration: 0.48 }, '-=0.35')
        .from('[data-hero-cta]', { opacity: 0, y: 14, stagger: 0.08, duration: 0.42 }, '-=0.3')
        .from('[data-hero-stat]', { opacity: 0, y: 12, stagger: 0.06, duration: 0.38 }, '-=0.25');
    }, stage);
  });

  onBeforeUnmount(() => {
    controllers = [];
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
