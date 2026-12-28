import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue';

gsap.registerPlugin(ScrollTrigger);

function isReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

interface DirectionVector {
  readonly x: number;
  readonly y: number;
  readonly rotation: number;
  readonly scale: number;
}

const DIRECTION_VECTORS: Readonly<Record<string, DirectionVector>> = {
  left: { x: -86, y: 14, rotation: -2.2, scale: 0.96 },
  right: { x: 86, y: 14, rotation: 2.2, scale: 0.96 },
  top: { x: 0, y: -56, rotation: 0, scale: 0.95 },
  bottom: { x: 0, y: 68, rotation: 0, scale: 0.95 },
  'top-left': { x: -72, y: -44, rotation: -3, scale: 0.94 },
  'top-right': { x: 72, y: -44, rotation: 3, scale: 0.94 },
  'bottom-left': { x: -72, y: 56, rotation: -2.6, scale: 0.94 },
  'bottom-right': { x: 72, y: 56, rotation: 2.6, scale: 0.94 },
};

const OMNI_DIRECTION_CYCLE: readonly string[] = [
  'left',
  'right',
  'top-left',
  'bottom-right',
  'bottom',
  'top-right',
  'bottom-left',
  'top',
];

function resolveDirectionVector(el: HTMLElement, index: number): DirectionVector {
  const customDir = el.dataset.animateDir;
  if (customDir) {
    const customVec = DIRECTION_VECTORS[customDir];
    if (customVec) {
      return customVec;
    }
  }
  const fallbackKey = OMNI_DIRECTION_CYCLE[index % OMNI_DIRECTION_CYCLE.length] ?? 'bottom';
  return DIRECTION_VECTORS[fallbackKey] ?? { x: 0, y: 60, rotation: 0, scale: 0.95 };
}

function collectInnerMotionNodes(card: HTMLElement) {
  return {
    media: Array.from(card.querySelectorAll<HTMLElement>('[data-animate-media]')),
    texts: Array.from(card.querySelectorAll<HTMLElement>('[data-animate-text]')),
    fades: Array.from(card.querySelectorAll<HTMLElement>('[data-animate-fade]')),
  };
}

/**
 * 供虛擬捲軸動態掛載之單張卡片播放「四面八方插入 + 文字上方插入／淡入」特效
 * - instantVisible 為 true 時不將起始透明度設為 0，避免動態排序／篩選首位卡片短暫透明
 * - 完整尊重 prefers-reduced-motion: reduce
 */
export function playDirectionalCardReveal(
  card: HTMLElement,
  index: number,
  instantVisible = false,
): void {
  if (isReducedMotion()) {
    return;
  }

  const vec = resolveDirectionVector(card, index);
  const { media, texts, fades } = collectInnerMotionNodes(card);
  const tl = gsap.timeline();

  tl.fromTo(
    card,
    {
      opacity: instantVisible ? 1 : 0,
      x: instantVisible ? vec.x * 0.42 : vec.x,
      y: instantVisible ? vec.y * 0.42 : vec.y,
      rotation: instantVisible ? vec.rotation * 0.45 : vec.rotation,
      scale: instantVisible ? 0.98 : vec.scale,
    },
    {
      opacity: 1,
      x: 0,
      y: 0,
      rotation: 0,
      scale: 1,
      duration: instantVisible ? 0.44 : 0.62,
      ease: 'power3.out',
      overwrite: 'auto',
      clearProps: 'transform,opacity',
    },
    0,
  );

  if (media.length > 0 && !instantVisible) {
    tl.fromTo(
      media,
      { opacity: 0, y: -16, scale: 0.92 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.42,
        stagger: 0.04,
        ease: 'power3.out',
        overwrite: 'auto',
        clearProps: 'transform,opacity',
      },
      0.12,
    );
  }

  if (texts.length > 0) {
    tl.fromTo(
      texts,
      { opacity: instantVisible ? 0.45 : 0, y: instantVisible ? -12 : -20 },
      {
        opacity: 1,
        y: 0,
        duration: instantVisible ? 0.34 : 0.42,
        stagger: instantVisible ? 0.02 : 0.03,
        ease: 'power3.out',
        overwrite: 'auto',
        clearProps: 'transform,opacity',
      },
      instantVisible ? 0.06 : 0.16,
    );
  }

  if (fades.length > 0) {
    tl.fromTo(
      fades,
      { opacity: instantVisible ? 0.55 : 0, y: instantVisible ? -8 : -10 },
      {
        opacity: 1,
        y: 0,
        duration: instantVisible ? 0.3 : 0.36,
        stagger: instantVisible ? 0.016 : 0.024,
        ease: 'power2.out',
        overwrite: 'auto',
        clearProps: 'transform,opacity',
      },
      instantVisible ? 0.09 : 0.24,
    );
  }
}

/**
 * Layer 2：GSAP ScrollTrigger 卡片四面八方捲動插入與文字上方插入／淡入引擎
 * 支援動態清單（排序／篩選／切換檢視）自動重置與刷新，確保卡片絕不殘留 opacity: 0
 */
export function useStaggerEntrance(
  containerRef: Ref<HTMLElement | null>,
  selector = '[data-animate]',
  refreshKey?: () => unknown,
) {
  let ctx: gsap.Context | null = null;

  const clearCardProps = (targets: readonly HTMLElement[]) => {
    gsap.set(targets, { clearProps: 'opacity,transform' });
    for (const card of targets) {
      const { media, texts, fades } = collectInnerMotionNodes(card);
      if (media.length > 0) {
        gsap.set(media, { clearProps: 'opacity,transform' });
      }
      if (texts.length > 0) {
        gsap.set(texts, { clearProps: 'opacity,transform' });
      }
      if (fades.length > 0) {
        gsap.set(fades, { clearProps: 'opacity,transform' });
      }
    }
  };

  const animateCardEntrance = (card: HTMLElement, index: number, delay = 0) => {
    const vec = resolveDirectionVector(card, index);
    const { media, texts, fades } = collectInnerMotionNodes(card);
    const tl = gsap.timeline({ delay });

    tl.fromTo(
      card,
      {
        opacity: 0,
        x: vec.x,
        y: vec.y,
        rotation: vec.rotation,
        scale: vec.scale,
      },
      {
        opacity: 1,
        x: 0,
        y: 0,
        rotation: 0,
        scale: 1,
        duration: 0.62,
        ease: 'power3.out',
        overwrite: 'auto',
        clearProps: 'transform,opacity',
      },
      0,
    );

    if (media.length > 0) {
      tl.fromTo(
        media,
        { opacity: 0, y: -16, scale: 0.92 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.42,
          stagger: 0.04,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
        0.12,
      );
    }

    if (texts.length > 0) {
      tl.fromTo(
        texts,
        { opacity: 0, y: -20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.03,
          ease: 'power3.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
        0.16,
      );
    }

    if (fades.length > 0) {
      tl.fromTo(
        fades,
        { opacity: 0, y: -10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.36,
          stagger: 0.024,
          ease: 'power2.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        },
        0.24,
      );
    }
  };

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

    // 先清除任何殘留之 inline opacity / transform，避免動態重排後出現隱形卡片
    clearCardProps(targets);

    if (isReducedMotion()) {
      return;
    }

    ctx = gsap.context(() => {
      const viewportThreshold = window.innerHeight * 0.96;

      // 清單因排序、搜尋、篩選或切換檢視而更新時：
      // 絕不將首屏可見卡片鎖定為 opacity: 0，從四面八方俐落切入並讓文字從上方滑落
      if (isRefresh) {
        targets.forEach((card, idx) => {
          const rect = card.getBoundingClientRect();
          if (idx < 6 || rect.top < viewportThreshold) {
            const vec = resolveDirectionVector(card, idx);
            const { texts, fades } = collectInnerMotionNodes(card);
            gsap.fromTo(
              card,
              {
                opacity: 1,
                x: vec.x * 0.42,
                y: vec.y * 0.42,
                rotation: vec.rotation * 0.45,
                scale: 0.98,
              },
              {
                opacity: 1,
                x: 0,
                y: 0,
                rotation: 0,
                scale: 1,
                duration: 0.42,
                delay: Math.min(idx, 5) * 0.035,
                ease: 'power3.out',
                overwrite: 'auto',
                clearProps: 'transform,opacity',
              },
            );

            if (texts.length > 0) {
              gsap.fromTo(
                texts,
                { opacity: 0.35, y: -14 },
                {
                  opacity: 1,
                  y: 0,
                  duration: 0.34,
                  stagger: 0.022,
                  delay: Math.min(idx, 5) * 0.035 + 0.06,
                  ease: 'power2.out',
                  overwrite: 'auto',
                  clearProps: 'transform,opacity',
                },
              );
            }

            if (fades.length > 0) {
              gsap.fromTo(
                fades,
                { opacity: 0.45, y: -8 },
                {
                  opacity: 1,
                  y: 0,
                  duration: 0.3,
                  stagger: 0.018,
                  delay: Math.min(idx, 5) * 0.035 + 0.09,
                  ease: 'power2.out',
                  overwrite: 'auto',
                  clearProps: 'transform,opacity',
                },
              );
            }
          } else {
            const vec = resolveDirectionVector(card, idx);
            const { media, texts, fades } = collectInnerMotionNodes(card);
            gsap.set(card, {
              opacity: 0,
              x: vec.x,
              y: vec.y,
              rotation: vec.rotation,
              scale: vec.scale,
            });
            if (media.length > 0) {
              gsap.set(media, { opacity: 0, y: -16, scale: 0.92 });
            }
            if (texts.length > 0) {
              gsap.set(texts, { opacity: 0, y: -20 });
            }
            if (fades.length > 0) {
              gsap.set(fades, { opacity: 0, y: -10 });
            }

            ScrollTrigger.create({
              trigger: card,
              start: 'top 93%',
              once: true,
              onEnter: () => {
                animateCardEntrance(card, idx, 0);
              },
              onEnterBack: () => {
                animateCardEntrance(card, idx, 0);
              },
            });
          }
        });
        ScrollTrigger.refresh();
        return;
      }

      let visibleSeq = 0;

      targets.forEach((card, idx) => {
        const rect = card.getBoundingClientRect();
        if (rect.top < viewportThreshold) {
          animateCardEntrance(card, idx, Math.min(visibleSeq, 6) * 0.075);
          visibleSeq += 1;
          return;
        }

        const vec = resolveDirectionVector(card, idx);
        const { media, texts, fades } = collectInnerMotionNodes(card);

        gsap.set(card, {
          opacity: 0,
          x: vec.x,
          y: vec.y,
          rotation: vec.rotation,
          scale: vec.scale,
        });
        if (media.length > 0) {
          gsap.set(media, { opacity: 0, y: -16, scale: 0.92 });
        }
        if (texts.length > 0) {
          gsap.set(texts, { opacity: 0, y: -20 });
        }
        if (fades.length > 0) {
          gsap.set(fades, { opacity: 0, y: -10 });
        }

        ScrollTrigger.create({
          trigger: card,
          start: 'top 93%',
          once: true,
          onEnter: () => {
            animateCardEntrance(card, idx, 0);
          },
          onEnterBack: () => {
            animateCardEntrance(card, idx, 0);
          },
        });
      });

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

      // 開場多圖層景深進場 Timeline（標題文字從上方插入／淡入，四大指標卡從四面切入）
      const heroStatEls = Array.from(stage.querySelectorAll<HTMLElement>('[data-hero-stat]'));
      const statVectors: readonly DirectionVector[] = [
        { x: -36, y: 12, rotation: -1.5, scale: 0.96 },
        { x: 0, y: -26, rotation: 0, scale: 0.96 },
        { x: 0, y: 28, rotation: 0, scale: 0.96 },
        { x: 36, y: 12, rotation: 1.5, scale: 0.96 },
      ];

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('[data-parallax-layer]', {
        opacity: 0,
        scale: 1.07,
        duration: 0.95,
        stagger: 0.055,
        clearProps: 'opacity,scale',
      })
        .from(
          '[data-hero-title]',
          { opacity: 0, y: -28, duration: 0.62, clearProps: 'transform,opacity' },
          '-=0.6',
        )
        .from(
          '[data-hero-copy]',
          { opacity: 0, y: -20, duration: 0.5, clearProps: 'transform,opacity' },
          '-=0.4',
        )
        .from(
          '[data-hero-cta]',
          { opacity: 0, y: -14, stagger: 0.08, duration: 0.42, clearProps: 'transform,opacity' },
          '-=0.34',
        );

      heroStatEls.forEach((statEl, idx) => {
        const vec = statVectors[idx % statVectors.length] ?? {
          x: 0,
          y: 20,
          rotation: 0,
          scale: 0.96,
        };
        tl.from(
          statEl,
          {
            opacity: 0,
            x: vec.x,
            y: vec.y,
            rotation: vec.rotation,
            scale: vec.scale,
            duration: 0.46,
            clearProps: 'transform,opacity',
          },
          idx === 0 ? '-=0.26' : '-=0.38',
        );
      });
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
