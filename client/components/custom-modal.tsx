import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useDragControls,
  type PanInfo,
} from "framer-motion";
import { cn } from "@/lib/utils";
import { project, spring } from "@/lib/motion";
import { useIsMobile } from "@/hooks/use-mobile";

interface CustomModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
  /** Accessible name for the dialog */
  ariaLabel?: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Apple drawer tuning (damping 0.8, response 0.3) as stiffness/damping
const SHEET_RETURN = { bounceStiffness: 438, bounceDamping: 34 };

/**
 * Modal surface.
 * Desktop: centered dialog that materializes (scale + blur + opacity together).
 * Mobile: bottom sheet that tracks the finger 1:1, rubber-bands upward, and
 * dismisses based on where the flick is projected to land, not where it
 * was released. It exits along the same path it entered.
 */
export function CustomModal({
  isOpen,
  onClose,
  children,
  className,
  ariaLabel,
}: CustomModalProps) {
  const isMobile = useIsMobile();
  const dragControls = useDragControls();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Lock page scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  // Escape to close, keep focus inside, restore it afterwards
  useEffect(() => {
    if (!isOpen) return;
    const returnFocusTo = document.activeElement as HTMLElement | null;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const nodes = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((node) => node.offsetParent !== null);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const frame = requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      returnFocusTo?.focus?.();
    };
  }, [isOpen]);

  const handleDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const height = panelRef.current?.offsetHeight ?? 600;
    // Decide from the projected resting point, so a short fast flick dismisses
    const projected = info.offset.y + project(info.velocity.y);
    if (projected > height * 0.35) onCloseRef.current();
  };

  const sheet = {
    initial: { y: "100%" },
    animate: { y: 0 },
    exit: { y: "100%" },
  };

  const dialog = {
    initial: { opacity: 0, scale: 0.94, filter: "blur(8px)" },
    animate: {
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
      transitionEnd: { filter: "none" },
    },
    exit: { opacity: 0, scale: 0.96, filter: "blur(6px)" },
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className={cn(
            "fixed inset-0 z-[70] flex justify-center",
            isMobile ? "items-end" : "items-center p-6",
          )}
        >
          {/* Dimming scrim: this is a modal task, so focus the user on it */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="absolute inset-0 bg-black/55"
            onClick={() => onCloseRef.current()}
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            tabIndex={-1}
            initial={isMobile ? sheet.initial : dialog.initial}
            animate={isMobile ? sheet.animate : dialog.animate}
            exit={isMobile ? sheet.exit : dialog.exit}
            transition={isMobile ? spring.sheet : spring.default}
            drag={isMobile ? "y" : false}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.06, bottom: 1 }}
            dragTransition={SHEET_RETURN}
            onDragEnd={handleDragEnd}
            className={cn(
              "material-thick relative flex w-full flex-col focus:outline-none",
              isMobile
                ? "max-h-[92dvh] rounded-t-[1.5rem] pb-[env(safe-area-inset-bottom)]"
                : "max-h-[90vh] max-w-[26rem] rounded-[1.5rem]",
              className,
            )}
          >
            {isMobile && (
              // Grab zone: dragging starts here so the form can still scroll
              <div
                className="flex h-7 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
                onPointerDown={(event) => dragControls.start(event)}
              >
                <span className="h-[5px] w-9 rounded-full bg-white/25" />
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
