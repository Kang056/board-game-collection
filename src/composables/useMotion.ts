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

/**
 * Layer 2：漫威主視覺動態舞台 GSAP Timeline 與滑鼠 3D 視差互動
 */
export function useHeroStageMotion(
  stageRef: Ref<HTMLElement | null>,
  visualCardRef: Ref<HTMLElement | null>,
  bgLayerRef: Ref<HTMLElement | null>,
) {
  let ctx: gsap.Context | null = null;

  const handlePointerMove = (event: MouseEvent) => {
    if (isReducedMotion()) {
      return;
    }
    const stage = stageRef.value;
    const card = visualCardRef.value;
    const bg = bgLayerRef.value;
    if (!stage || !card) {
      return;
    }

    const rect = stage.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width - 0.5;
    const relY = (event.clientY - rect.top) / rect.height - 0.5;

    gsap.to(card, {
      rotateY: relX * 16,
      rotateX: -relY * 12,
      x: relX * 18,
      y: relY * 14,
      duration: 0.45,
      ease: 'power2.out',
      transformPerspective: 900,
    });

    if (bg) {
      gsap.to(bg, {
        x: -relX * 26,
        y: -relY * 18,
        duration: 0.65,
        ease: 'power2.out',
      });
    }
  };

  const handlePointerLeave = () => {
    if (isReducedMotion()) {
      return;
    }
    if (visualCardRef.value) {
      gsap.to(visualCardRef.value, {
        rotateX: 0,
        rotateY: 0,
        x: 0,
        y: 0,
        duration: 0.6,
        ease: 'power3.out',
      });
    }
    if (bgLayerRef.value) {
      gsap.to(bgLayerRef.value, {
        x: 0,
        y: 0,
        duration: 0.7,
        ease: 'power3.out',
      });
    }
  };

  onMounted(() => {
    const stage = stageRef.value;
    if (!stage || isReducedMotion()) {
      return;
    }

    ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('[data-hero-badge]', { opacity: 0, y: -14, duration: 0.45 })
        .from('[data-hero-title]', { opacity: 0, y: 26, duration: 0.65 }, '-=0.2')
        .from('[data-hero-copy]', { opacity: 0, y: 18, duration: 0.5 }, '-=0.35')
        .from('[data-hero-cta]', { opacity: 0, y: 16, stagger: 0.08, duration: 0.45 }, '-=0.3')
        .from('[data-hero-stat]', { opacity: 0, y: 14, stagger: 0.06, duration: 0.4 }, '-=0.25')
        .from(
          '[data-hero-visual]',
          { opacity: 0, scale: 0.9, rotateY: -12, duration: 0.85, ease: 'back.out(1.2)' },
          '-=0.75',
        );
    }, stage);
  });

  onBeforeUnmount(() => {
    ctx?.revert();
    ctx = null;
  });

  return {
    handlePointerMove,
    handlePointerLeave,
  };
}
