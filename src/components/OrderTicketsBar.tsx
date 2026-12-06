import {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';
import {getLabelIconDataUrl, ingredientIdToLabelKey} from '../assets/ingredientLabels';
import {INGREDIENT_DISPLAY_NAMES, RECIPES} from '../game/config';
import {CustomerState, IngredientId, OrderTicket} from '../game/types';

export interface OrderTicketSnapshot {
  orderId: string;
  customerId: string;
  customerNumber: number;
  recipeId: string;
  recipeName: string;
  price: number;
  status: OrderTicket['status'];
  remaining: number;
  maxRemaining: number;
  isInspector?: boolean;
}

export interface CustomerOutcomeSnapshot {
  id: string;
  state: CustomerState;
  orderId: string | null;
  orderStatus: OrderTicket['status'] | null;
}

interface OrderTicketsBarProps {
  activeOrders: OrderTicketSnapshot[];
  customers: CustomerOutcomeSnapshot[];
}

type TicketVisualPhase = 'active' | 'completed' | 'expired';

interface VisualTicket {
  orderId: string;
  customerId: string;
  order: OrderTicketSnapshot;
  phase: TicketVisualPhase;
}

function interpolateHexColor(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const ar = parseInt(a.slice(1, 3), 16);
  const ag = parseInt(a.slice(3, 5), 16);
  const ab = parseInt(a.slice(5, 7), 16);
  const br = parseInt(b.slice(1, 3), 16);
  const bg = parseInt(b.slice(3, 5), 16);
  const bb = parseInt(b.slice(5, 7), 16);
  const r = Math.round(ar + (br - ar) * clamped);
  const g = Math.round(ag + (bg - ag) * clamped);
  const bl = Math.round(ab + (bb - ab) * clamped);
  return `rgb(${r}, ${g}, ${bl})`;
}

/**
 * Smoothly transitions patience bar color:
 * High (1.0..0.60): green -> yellow
 * Medium (0.60..0.30): yellow -> orange
 * Low -> Critical (0.30..0.0): orange -> dark orange
 */
export function getPatienceBarColor(ratio: number): string {
  const r = Math.max(0, Math.min(1, ratio));
  if (r >= 0.6) {
    const t = (1 - r) / 0.4;
    return interpolateHexColor('#3eb34f', '#f2c938', t);
  }
  if (r >= 0.3) {
    const t = (0.6 - r) / 0.3;
    return interpolateHexColor('#f2c938', '#f07b22', t);
  }
  const t = (0.3 - r) / 0.3;
  return interpolateHexColor('#f07b22', '#b83514', t);
}

function PizzaDishPixelIcon({recipeId}: {recipeId: string}) {
  // Crisp 16x16 pixel-art pizza icon tailored to recipe (Margherita / Meat Pizza / Sausage Pizza)
  const isMeat = recipeId === 'meat_pizza';
  const isSausage = recipeId === 'sausage_pizza';

  return (
    <svg
      viewBox="0 0 16 16"
      className="w-[clamp(44px,4.2vw,76px)] h-[clamp(44px,4.2vw,76px)] shrink-0"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Wooden board subtle shadow */}
      <rect x="2" y="13" width="12" height="2" fill="#8a5429" />
      <rect x="3" y="12" width="10" height="1" fill="#b87d48" />

      {/* Dark brown pixel outline of round pizza */}
      <rect x="5" y="1" width="6" height="1" fill="#2b1d19" />
      <rect x="3" y="2" width="2" height="1" fill="#2b1d19" />
      <rect x="11" y="2" width="2" height="1" fill="#2b1d19" />
      <rect x="2" y="3" width="1" height="2" fill="#2b1d19" />
      <rect x="13" y="3" width="1" height="2" fill="#2b1d19" />
      <rect x="1" y="5" width="1" height="5" fill="#2b1d19" />
      <rect x="14" y="5" width="1" height="5" fill="#2b1d19" />
      <rect x="2" y="10" width="1" height="2" fill="#2b1d19" />
      <rect x="13" y="10" width="1" height="2" fill="#2b1d19" />
      <rect x="3" y="12" width="2" height="1" fill="#2b1d19" />
      <rect x="11" y="12" width="2" height="1" fill="#2b1d19" />
      <rect x="5" y="13" width="6" height="1" fill="#2b1d19" />

      {/* Golden crust rim */}
      <rect x="5" y="2" width="6" height="11" fill="#d6893a" />
      <rect x="3" y="3" width="10" height="9" fill="#d6893a" />
      <rect x="2" y="5" width="12" height="5" fill="#d6893a" />
      {/* Crust highlights & blister spots */}
      <rect x="5" y="2" width="4" height="1" fill="#ebb05b" />
      <rect x="3" y="4" width="1" height="2" fill="#ebb05b" />
      <rect x="11" y="11" width="1" height="1" fill="#8c441c" />
      <rect x="4" y="11" width="1" height="1" fill="#8c441c" />

      {/* Red tomato sauce base */}
      <rect x="5" y="4" width="6" height="7" fill="#c83728" />
      <rect x="4" y="5" width="8" height="5" fill="#c83728" />

      {/* Melted mozzarella */}
      <rect x="5" y="5" width="6" height="5" fill="#ffd55a" />
      <rect x="4" y="6" width="8" height="3" fill="#ffd55a" />
      <rect x="5" y="5" width="2" height="2" fill="#fff3b0" />
      <rect x="9" y="8" width="2" height="1" fill="#fff3b0" />
      {/* Sauce peek spots */}
      <rect x="8" y="6" width="1" height="1" fill="#c83728" />
      <rect x="5" y="9" width="1" height="1" fill="#c83728" />

      {isMeat ? (
        <>
          {/* Prosciutto / meat slices matching meat label */}
          <rect x="5" y="6" width="3" height="2" fill="#E8505E" />
          <rect x="6" y="6" width="1" height="1" fill="#F2C896" />
          <rect x="9" y="5" width="2" height="2" fill="#E8505E" />
          <rect x="10" y="6" width="1" height="1" fill="#F2C896" />
          <rect x="7" y="8" width="3" height="2" fill="#B8303F" />
          <rect x="8" y="8" width="1" height="1" fill="#F2C896" />
        </>
      ) : isSausage ? (
        <>
          {/* Spicy sausage slices matching sausage label */}
          <rect x="5" y="5" width="2" height="2" fill="#C9472F" />
          <rect x="5" y="5" width="1" height="1" fill="#F5A07F" />
          <rect x="9" y="5" width="2" height="2" fill="#C9472F" />
          <rect x="10" y="6" width="1" height="1" fill="#F5A07F" />
          <rect x="7" y="7" width="2" height="2" fill="#8E3A2E" />
          <rect x="7" y="7" width="1" height="1" fill="#F5A07F" />
          <rect x="5" y="8" width="2" height="2" fill="#C9472F" />
        </>
      ) : (
        <>
          {/* Fresh green basil leaves for Margherita */}
          <rect x="6" y="6" width="2" height="2" fill="#3b8c47" />
          <rect x="6" y="6" width="1" height="1" fill="#5cc26a" />
          <rect x="9" y="6" width="2" height="1" fill="#3b8c47" />
          <rect x="7" y="9" width="2" height="1" fill="#3b8c47" />
        </>
      )}
    </svg>
  );
}

function IngredientPixelIcon({ingredient}: {ingredient: IngredientId}) {
  const key = ingredientIdToLabelKey(ingredient);
  const src = getLabelIconDataUrl(key);
  const alt = INGREDIENT_DISPLAY_NAMES[ingredient];

  if (!src) {
    return null;
  }

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className="w-[84%] h-[84%] object-contain select-none [image-rendering:pixelated]"
    />
  );
}

const COMPLETED_EXIT_MS = 680;
const EXPIRED_EXIT_MS = 1150;

export function OrderTicketsBar({activeOrders, customers}: OrderTicketsBarProps) {
  const [tickets, setTickets] = useState<VisualTicket[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        window.clearTimeout(timerId);
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    const activeById = new Map(activeOrders.map((o) => [o.orderId, o]));
    const customerById = new Map(customers.map((c) => [c.id, c]));

    setTickets((prev) => {
      const next: VisualTicket[] = [];
      const seenOrderIds = new Set<string>();

      for (const existing of prev) {
        seenOrderIds.add(existing.orderId);
        const latest = activeById.get(existing.orderId);

        if (latest && existing.phase === 'active') {
          next.push({
            ...existing,
            order: latest,
          });
          continue;
        }

        if (existing.phase === 'active' && !latest) {
          // Order just finished or expired — keep ticket briefly for feedback animation
          const cust = customerById.get(existing.customerId);
          const isCompleted =
            cust?.orderStatus === 'COMPLETED' || cust?.state === 'LEAVING';
          const outcome: TicketVisualPhase = isCompleted ? 'completed' : 'expired';
          const holdMs = outcome === 'completed' ? COMPLETED_EXIT_MS : EXPIRED_EXIT_MS;

          if (!timersRef.current.has(existing.orderId)) {
            const timeoutId = window.setTimeout(() => {
              timersRef.current.delete(existing.orderId);
              setTickets((curr) => curr.filter((t) => t.orderId !== existing.orderId));
            }, holdMs);
            timersRef.current.set(existing.orderId, timeoutId);
          }

          next.push({
            ...existing,
            order:
              outcome === 'expired'
                ? {...existing.order, remaining: 0}
                : existing.order,
            phase: outcome,
          });
          continue;
        }

        // Already in 'completed' or 'expired' exit hold
        next.push(existing);
      }

      // Append any newly appeared active orders
      for (const order of activeOrders) {
        if (!seenOrderIds.has(order.orderId)) {
          next.push({
            orderId: order.orderId,
            customerId: order.customerId,
            order,
            phase: 'active',
          });
        }
      }

      return next;
    });
  }, [activeOrders, customers]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="pointer-events-none absolute top-[clamp(8px,1vw,20px)] left-[clamp(12px,1.2vw,24px)] z-10 flex items-start gap-[clamp(8px,0.8vw,16px)] max-w-[calc(100%-2rem)] overflow-visible"
        aria-live="polite"
        aria-label="Active orders"
      >
        <AnimatePresence mode="popLayout">
          {tickets.map((ticket) => {
            const {order, phase} = ticket;
            const recipe = RECIPES[order.recipeId];
            const steps: IngredientId[] = recipe ? recipe.steps : ['dough', 'sauce', 'cheese'];
            const remainingRatio =
              order.maxRemaining > 0 ? Math.max(0, Math.min(1, order.remaining / order.maxRemaining)) : 0;
            const barColor = getPatienceBarColor(remainingRatio);
            const isCritical = phase === 'active' && remainingRatio <= 0.25;

            const borderColorClass =
              phase === 'completed'
                ? 'border-[#2f8a3e]'
                : phase === 'expired'
                  ? 'border-[#b83227]'
                  : isCritical
                    ? 'border-[#8f2e17]'
                    : 'border-[#3d2720]';

            const boxShadowStyle =
              phase === 'completed'
                ? '0 0 18px rgba(81, 207, 102, 0.78), 4px 4px 0 #1b3d22'
                : phase === 'expired'
                  ? '0 0 18px rgba(217, 72, 36, 0.78), 4px 4px 0 #3d1410'
                  : '4px 4px 0 rgba(18, 11, 9, 0.92)';

            const animateTarget =
              phase === 'completed'
                ? {
                    opacity: [1, 1, 0],
                    x: 0,
                    y: [0, -4, -22],
                    scale: [1, 1.09, 0.92],
                    rotate: 0,
                  }
                : phase === 'expired'
                  ? {
                      opacity: [1, 1, 1, 1, 1, 1, 1, 0],
                      x: [0, -7, 7, -6, 6, -4, 4, 0],
                      y: 0,
                      scale: [1, 1.03, 1.02, 1.02, 1.01, 1, 1, 0.72],
                      rotate: [0, -2.5, 2.5, -2, 2, -1, 1, 0],
                    }
                  : {
                      opacity: 1,
                      x: 0,
                      y: 0,
                      scale: 1,
                      rotate: 0,
                    };

            const animateTransition =
              phase === 'completed'
                ? {
                    duration: 0.66,
                    times: [0, 0.42, 1],
                    ease: [0.16, 1, 0.3, 1] as const,
                  }
                : phase === 'expired'
                  ? {
                      duration: 1.12,
                      times: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 1],
                      ease: 'easeOut' as const,
                    }
                  : {
                      duration: 0.28,
                      ease: [0.16, 1, 0.3, 1] as const,
                    };

            return (
              <motion.div
                key={ticket.orderId}
                layout="position"
                initial={{opacity: 0, x: -34, scale: 0.9}}
                animate={animateTarget}
                exit={{opacity: 0, scale: 0.85, transition: {duration: 0.12}}}
                transition={{
                  layout: {duration: 0.24, ease: [0.16, 1, 0.3, 1]},
                  ...animateTransition,
                }}
                style={{boxShadow: boxShadowStyle}}
                className={`relative w-[clamp(112px,11.5vw,210px)] bg-[#fdf6e9] border-2 ${borderColorClass} text-[#2b1d19] shrink-0 overflow-hidden`}
              >
                {/* Top ticket receipt strip */}
                <div
                  className={`flex items-center justify-between px-[clamp(8px,0.7vw,14px)] py-[clamp(3px,0.28vw,6px)] border-b text-[clamp(11px,0.85vw,15px)] font-mono-tabular leading-tight ${
                    order.isInspector
                      ? 'bg-[#2b394a] border-[#1a232e] text-[#ffd43b]'
                      : 'bg-[#f2e4cc] border-[#cbb28d] text-[#4a3127]'
                  }`}
                >
                  <span className="font-bold">
                    {order.isInspector ? 'INSP' : `#${order.customerNumber}`}
                  </span>
                  <span
                    className={`font-semibold ${
                      order.isInspector ? 'text-[#8ce99a]' : 'text-[#3b7a47]'
                    }`}
                  >
                    ${order.price}
                  </span>
                </div>

                {/* Dish Icon */}
                <div className="flex items-center justify-center pt-[clamp(6px,0.6vw,12px)] pb-[clamp(4px,0.4vw,8px)] px-2">
                  <PizzaDishPixelIcon recipeId={order.recipeId} />
                </div>

                {/* Horizontal Ingredients Row */}
                <div className="flex items-center justify-center gap-[clamp(4px,0.4vw,8px)] px-[clamp(6px,0.6vw,12px)] pb-[clamp(6px,0.6vw,12px)]">
                  {steps.map((ing, idx) => {
                    const isSpecialMeat = ing === 'meat' || ing === 'sausage';
                    return (
                      <div
                        key={`${order.orderId}_${ing}_${idx}`}
                        className={`w-[clamp(24px,2.2vw,40px)] h-[clamp(24px,2.2vw,40px)] flex items-center justify-center bg-[#f2e4cc] border ${
                          isSpecialMeat
                            ? 'border-[#c83728] ring-2 ring-[#ffd43b] shadow-sm'
                            : 'border-[#b59776]'
                        }`}
                        title={ing}
                      >
                        <IngredientPixelIcon ingredient={ing} />
                      </div>
                    );
                  })}
                </div>

                {/* Remaining Hunger (or Inspector Patience) Progress Bar */}
                <div className="px-[clamp(6px,0.6vw,12px)] pb-[clamp(6px,0.6vw,12px)]">
                  <div
                    className="h-[clamp(10px,0.9vw,16px)] w-full bg-[#3a261f] border-2 border-[#2b1d19] overflow-hidden relative"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={order.maxRemaining}
                    aria-valuenow={Math.round(order.remaining)}
                    aria-label={order.isInspector ? 'Inspector patience' : `Order #${order.customerNumber} remaining hunger`}
                  >
                    <div
                      className="h-full origin-left transition-[transform] duration-100 ease-linear relative"
                      style={{
                        transform: `scaleX(${remainingRatio})`,
                        backgroundColor: barColor,
                      }}
                    >
                      <div className="absolute inset-x-0 top-0 h-[2px] bg-white/30" />
                    </div>
                  </div>
                </div>

                {/* Completion / Expiration highlight overlay */}
                {phase === 'completed' && (
                  <div
                    className="absolute inset-0 bg-[#40c057]/30 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <div className="px-[clamp(6px,0.6vw,12px)] py-[clamp(2px,0.25vw,5px)] bg-[#2f8a3e] border-2 border-[#1b3d22] text-[#fdf6e9] font-pixel text-[clamp(12px,1vw,18px)] font-bold shadow-sm">
                      SERVED
                    </div>
                  </div>
                )}

                {phase === 'expired' && (
                  <div
                    className="absolute inset-0 bg-[#d94824]/35 flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <div className="px-[clamp(6px,0.6vw,12px)] py-[clamp(2px,0.25vw,5px)] bg-[#b83227] border-2 border-[#3d1410] text-[#fdf6e9] font-pixel text-[clamp(12px,1vw,18px)] font-bold shadow-sm">
                      EXPIRED
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
