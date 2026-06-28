import React, { useState, useEffect, useRef, useCallback } from "react";
import { Wallet, ChevronRight, X, Copy, Check, TrendingUp, Dices, Bomb, Coins, History, Settings, ShieldCheck, ArrowUpRight, ArrowDownLeft, Spade } from "lucide-react";

/**
 * ============================================================================
 * DESIGN TOKENS — "Подпольный карточный клуб / биржевой тикер" (v2, доработка)
 * ----------------------------------------------------------------------------
 * Плоская заливка читалась как дешёвый макет — основная правка здесь: глубина
 * через многослойные тени и тонкие градиенты вместо однородных плоскостей,
 * мягкое свечение вокруг акцентных элементов, более точная типографика.
 *
 * felt        #081A13  база — чуть темнее и контрастнее прежнего
 * feltGrad    линейный градиент felt → felt2, используется на всех "плоских"
 *             поверхностях вместо сплошной заливки — даёт ощущение материала,
 *             а не закрашенного прямоугольника
 * felt2       #102A1F  карточки/панели
 * felt3       #16332578 поверхности активных/hover состояний
 * line        #1F4530  тонкие разделители — оставлены, работали хорошо
 * lineLit     #2C5A3E  более яркая версия линии для подсвеченных краёв
 * amber       #E8B454  чуть теплее и светлее прежнего — лучше читается как "золото"
 * amberDeep   #B8821F  тёмный край градиента на амбер-поверхностях
 * amberDim    #8A6A2E  приглушённый акцент
 * red / redDeep  пара для градиента на проигрыше/опасности
 * cream / creamDim  текст, без изменений — работали хорошо
 *
 * Тени: shadowCard (мягкая, для приподнятых панелей), shadowGlow (цветное
 * свечение под акцентными кнопками — главный приём "премиальности")
 *
 * Display: "Fraunces" — карточный, чуть эксцентричный сериф для названий игр
 * Body: "Inter" — нейтральный, не мешает цифрам
 * Mono: "IBM Plex Mono" — для баланса, коэффициентов, hash'ей provably fair
 * ============================================================================
 */

const FONT_LINKS = (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700;9..144,800&family=Inter:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap');

    * { box-sizing: border-box; }
    body { -webkit-font-smoothing: antialiased; }

    @keyframes shimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }
    @keyframes floatGlow {
      0%, 100% { opacity: 0.5; transform: scale(1); }
      50% { opacity: 0.8; transform: scale(1.08); }
    }
    @keyframes cardFlip {
      from { transform: rotateY(90deg) scale(0.9); opacity: 0; }
      to { transform: rotateY(0deg) scale(1); opacity: 1; }
    }
    @keyframes popIn {
      from { transform: scale(0.85); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
  `}</style>
);

const COLORS = {
  felt: "#081A13",
  felt2: "#102A1F",
  felt3: "#173a2a",
  feltDeep: "#04100A",
  line: "#1F4530",
  lineLit: "#2C5A3E",
  amber: "#E8B454",
  amberLight: "#F5CD7E",
  amberDeep: "#B8821F",
  amberDim: "#8A6A2E",
  red: "#D85C50",
  redDeep: "#9C3A30",
  cream: "#F6F1E4",
  creamDim: "#9FB3A6",
};

// Многослойные тени — переменные, чтобы применять единообразно везде вместо
// произвольных box-shadow в каждом компоненте.
const SHADOWS = {
  card: "0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 24px -8px rgba(0,0,0,0.55), 0 2px 6px rgba(0,0,0,0.3)",
  cardHover: "0 1px 0 rgba(255,255,255,0.06) inset, 0 14px 32px -10px rgba(0,0,0,0.6), 0 4px 10px rgba(0,0,0,0.35)",
  raised: "0 1px 0 rgba(255,255,255,0.05) inset, 0 4px 12px -4px rgba(0,0,0,0.5)",
  amberGlow: "0 4px 20px -2px rgba(232,180,84,0.45), 0 1px 0 rgba(255,255,255,0.25) inset",
  amberGlowSoft: "0 2px 14px -2px rgba(232,180,84,0.28)",
  inset: "inset 0 1px 3px rgba(0,0,0,0.4), inset 0 -1px 0 rgba(255,255,255,0.03)",
};

// Градиенты на ключевых поверхностях вместо плоской заливки.
const GRADIENTS = {
  feltBg: `radial-gradient(120% 100% at 50% -10%, #133526 0%, ${COLORS.felt} 45%, ${COLORS.feltDeep} 100%)`,
  card: `linear-gradient(165deg, ${COLORS.felt3} 0%, ${COLORS.felt2} 100%)`,
  cardSubtle: `linear-gradient(165deg, rgba(255,255,255,0.025) 0%, rgba(0,0,0,0.08) 100%)`,
  amberButton: `linear-gradient(165deg, ${COLORS.amberLight} 0%, ${COLORS.amber} 55%, ${COLORS.amberDeep} 100%)`,
  amberButtonHover: `linear-gradient(165deg, ${COLORS.amberLight} 0%, ${COLORS.amberLight} 55%, ${COLORS.amber} 100%)`,
  ghostPanel: `linear-gradient(180deg, ${COLORS.felt2} 0%, ${COLORS.felt} 100%)`,
  sheetTop: `linear-gradient(180deg, ${COLORS.felt3} 0%, ${COLORS.felt2} 100%)`,
};

// Единая шкала отступов/радиусов — устраняет "случайные" числа по всему файлу.
const RADIUS = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };
const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

// ---------------------------------------------------------------------------
// Mock data layer — заглушки вместо реального бэкенда/TON Connect
// ---------------------------------------------------------------------------

const GAMES = [
  {
    id: "crash",
    name: "Crash",
    tagline: "Забери до взрыва",
    icon: TrendingUp,
    minBet: 0.5,
    accent: COLORS.amber,
  },
  {
    id: "dice",
    name: "Dice",
    tagline: "Больше или меньше",
    icon: Dices,
    minBet: 0.1,
    accent: "#6FA88A",
  },
  {
    id: "mines",
    name: "Mines",
    tagline: "Открывай клетки, избегай мин",
    icon: Bomb,
    minBet: 0.2,
    accent: "#C2453B",
  },
  {
    id: "coinflip",
    name: "Coinflip",
    tagline: "Орёл или решка, 50/50",
    icon: Coins,
    minBet: 0.1,
    accent: "#7C93C9",
  },
  {
    id: "blackjack",
    name: "Blackjack",
    tagline: "Наберите 21, не перебрав",
    icon: Spade,
    minBet: 1,
    accent: "#D8C9A3",
  },
];

function randomTickerEvent() {
  const games = ["Crash", "Dice", "Mines", "Coinflip"];
  const game = games[Math.floor(Math.random() * games.length)];
  const win = Math.random() > 0.45;
  const amount = (Math.random() * 40 + 0.5).toFixed(2);
  const user = "Player" + Math.floor(1000 + Math.random() * 8999);
  return { id: Math.random().toString(36).slice(2), game, win, amount, user };
}

function shortAddr(addr) {
  if (!addr) return "";
  return addr.slice(0, 4) + "…" + addr.slice(-4);
}

// ---------------------------------------------------------------------------
// Signature element: Live ticker strip
// ---------------------------------------------------------------------------

function LiveTicker() {
  const [events, setEvents] = useState(() =>
    Array.from({ length: 14 }, randomTickerEvent)
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setEvents((prev) => [randomTickerEvent(), ...prev.slice(0, 13)]);
    }, 2600);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        background: `linear-gradient(180deg, ${COLORS.feltDeep} 0%, ${COLORS.felt2} 100%)`,
        borderBottom: `1px solid ${COLORS.line}`,
        boxShadow: "inset 0 -6px 10px -8px rgba(0,0,0,0.5)",
        overflow: "hidden",
        position: "relative",
        height: 34,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 28,
          background: `linear-gradient(90deg, ${COLORS.felt2}, transparent)`,
          zIndex: 2,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          bottom: 0,
          width: 28,
          background: `linear-gradient(270deg, ${COLORS.felt2}, transparent)`,
          zIndex: 2,
        }}
      />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          height: "100%",
          paddingLeft: 14,
          whiteSpace: "nowrap",
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 11.5,
          letterSpacing: 0.2,
        }}
      >
        {events.map((e) => (
          <span
            key={e.id}
            style={{
              color: e.win ? COLORS.amber : COLORS.creamDim,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              opacity: 0.95,
            }}
          >
            <span style={{ color: COLORS.creamDim, opacity: 0.7 }}>
              {e.user}
            </span>
            <span style={{ opacity: 0.5 }}>·</span>
            <span>{e.game}</span>
            <span style={{ opacity: 0.5 }}>·</span>
            <span style={{ fontWeight: 600 }}>
              {e.win ? "+" : "−"}
              {e.amount} TON
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Wallet connect (mock TON Connect flow)
// ---------------------------------------------------------------------------

// TEST_MODE: тестовая версия для друзей/тестеров, без реальных денег.
// true  -> доступен только Demo-баланс, кнопка Real показывает "скоро"
// false -> полный режим с TON Connect (включить, когда дойдём до реального запуска)
const TEST_MODE = true;

const DEMO_STARTING_BALANCE = 100; // выдаём демо-баланс при первом входе, чтобы сразу было с чем играть

function useWallet() {
  const [mode, setMode] = useState(TEST_MODE ? "demo" : "real"); // "real" | "demo"
  const [status, setStatus] = useState("disconnected"); // disconnected | connecting | connected
  const [address, setAddress] = useState(null);
  const [realBalance, setRealBalance] = useState(0);
  const [demoBalance, setDemoBalance] = useState(DEMO_STARTING_BALANCE);

  const connect = useCallback(() => {
    setStatus("connecting");
    setTimeout(() => {
      const fake =
        "EQ" +
        Array.from({ length: 11 }, () =>
          "0123456789ABCDEFabcdef"[Math.floor(Math.random() * 22)]
        ).join("") +
        "...";
      setAddress(fake);
      setRealBalance(128.4521);
      setStatus("connected");
    }, 1100);
  }, []);

  const disconnect = useCallback(() => {
    setStatus("disconnected");
    setAddress(null);
    setRealBalance(0);
  }, []);

  const resetDemo = useCallback(() => {
    setDemoBalance(DEMO_STARTING_BALANCE);
  }, []);

  // balance/setBalance — "активный" баланс в зависимости от режима.
  // Игры (Dice, Mines и т.д.) обращаются именно сюда и не должны знать,
  // в каком режиме сейчас находится пользователь.
  const balance = mode === "demo" ? demoBalance : realBalance;
  const setBalance = mode === "demo" ? setDemoBalance : setRealBalance;

  return {
    mode,
    setMode,
    status,
    address,
    balance,
    setBalance,
    realBalance,
    demoBalance,
    connect,
    disconnect,
    resetDemo,
  };
}

function WalletPanel({ wallet, onClose }) {
  const [copied, setCopied] = useState(false);
  const { mode, setMode, status, address, balance, connect, disconnect, resetDemo, realBalance, demoBalance } = wallet;
  const isDemo = mode === "demo";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        alignItems: "flex-end",
      }}
    >
      <div
        onClick={onClose}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(5,12,9,0.7)",
          backdropFilter: "blur(2px)",
        }}
      />
      <div
        style={{
          position: "relative",
          width: "100%",
          background: COLORS.felt2,
          borderTop: `1px solid ${COLORS.line}`,
          borderRadius: "20px 20px 0 0",
          padding: "20px 18px 28px",
          fontFamily: "Inter, sans-serif",
          color: COLORS.cream,
          animation: "slideUp 0.28s ease-out",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 18,
          }}
        >
          <span
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: 19,
              fontWeight: 600,
            }}
          >
            Кошелёк
          </span>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: COLORS.creamDim,
              cursor: "pointer",
              padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Переключатель Real / Demo — независимо от того, подключен кошелёк или нет */}
        <div
          style={{
            display: "flex",
            background: COLORS.felt3,
            borderRadius: 10,
            padding: 3,
            marginBottom: 18,
          }}
        >
          {[
            { key: "real", label: TEST_MODE ? "Реальный · скоро" : "Реальный" },
            { key: "demo", label: "Demo" },
          ].map((m) => {
            const disabled = TEST_MODE && m.key === "real";
            return (
              <button
                key={m.key}
                onClick={() => !disabled && setMode(m.key)}
                disabled={disabled}
                style={{
                  flex: 1,
                  padding: "9px 0",
                  borderRadius: 8,
                  border: "none",
                  background: mode === m.key ? COLORS.amber : "transparent",
                  color: disabled ? COLORS.amberDim : mode === m.key ? "#1A1305" : COLORS.creamDim,
                  fontWeight: 600,
                  fontSize: disabled ? 11.5 : 13,
                  cursor: disabled ? "not-allowed" : "pointer",
                  opacity: disabled ? 0.6 : 1,
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {isDemo ? (
          <div>
            <div
              style={{
                background: GRADIENTS.card,
                borderRadius: RADIUS.lg,
                padding: SPACE.lg,
                marginBottom: SPACE.md,
                border: `1px solid ${COLORS.line}`,
                boxShadow: SHADOWS.raised,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: COLORS.creamDim,
                  textTransform: "uppercase",
                  letterSpacing: 0.6,
                  marginBottom: 6,
                }}
              >
                Demo-баланс
              </div>
              <div
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 28,
                  fontWeight: 600,
                  color: COLORS.amber,
                }}
              >
                {demoBalance.toFixed(4)} <span style={{ fontSize: 15, color: COLORS.creamDim }}>DEMO</span>
              </div>
            </div>
            <p style={{ color: COLORS.creamDim, fontSize: 12.5, lineHeight: 1.5, marginBottom: 14 }}>
              Demo-баланс не связан с реальными деньгами — можно тренироваться
              на играх без риска. Кошелёк подключать не нужно.
            </p>
            <button
              onClick={resetDemo}
              style={{
                width: "100%",
                background: "none",
                border: `1px solid ${COLORS.line}`,
                color: COLORS.creamDim,
                borderRadius: 12,
                padding: "12px 0",
                fontSize: 13.5,
                cursor: "pointer",
              }}
            >
              Сбросить demo-баланс до {DEMO_STARTING_BALANCE}
            </button>
          </div>
        ) : status !== "connected" ? (
          <div style={{ textAlign: "center", padding: "18px 0 8px" }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: RADIUS.lg,
                background: GRADIENTS.card,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
                border: `1px solid ${COLORS.line}`,
                boxShadow: SHADOWS.raised,
              }}
            >
              <Wallet size={24} color={COLORS.amber} />
            </div>
            <p
              style={{
                color: COLORS.creamDim,
                fontSize: 13.5,
                marginBottom: 20,
                lineHeight: 1.5,
              }}
            >
              Подключите TON-кошелёк, чтобы делать ставки
              <br />и выводить выигрыши напрямую
            </p>
            <button
              onClick={connect}
              disabled={status === "connecting"}
              style={{
                width: "100%",
                background: GRADIENTS.amberButton,
                color: "#1A1305",
                border: "none",
                borderRadius: RADIUS.md,
                padding: "15px 0",
                fontWeight: 700,
                fontSize: 14.5,
                letterSpacing: 0.2,
                boxShadow: SHADOWS.amberGlow,
                cursor: status === "connecting" ? "default" : "pointer",
                opacity: status === "connecting" ? 0.75 : 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              {status === "connecting" ? (
                <>
                  <Spinner /> Подключение…
                </>
              ) : (
                "Подключить через TON Connect"
              )}
            </button>
          </div>
        ) : (
          <div>
            <div
              style={{
                background: GRADIENTS.card,
                borderRadius: RADIUS.lg,
                padding: SPACE.lg,
                marginBottom: SPACE.md,
                border: `1px solid ${COLORS.line}`,
                boxShadow: SHADOWS.raised,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: COLORS.creamDim,
                  textTransform: "uppercase",
                  letterSpacing: 0.6,
                  marginBottom: 6,
                }}
              >
                Баланс
              </div>
              <div
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 28,
                  fontWeight: 600,
                  color: COLORS.amber,
                  marginBottom: 12,
                }}
              >
                {balance.toFixed(4)} <span style={{ fontSize: 15, color: COLORS.creamDim }}>TON</span>
              </div>
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  alignItems: "center",
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 12.5,
                  color: COLORS.creamDim,
                }}
              >
                <span>{shortAddr(address)}</span>
                <button
                  onClick={() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1400);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: COLORS.creamDim,
                    cursor: "pointer",
                    display: "flex",
                  }}
                >
                  {copied ? (
                    <Check size={14} color={COLORS.amber} />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
              <ActionBtn icon={ArrowDownLeft} label="Депозит" />
              <ActionBtn icon={ArrowUpRight} label="Вывод" />
            </div>

            <button
              onClick={disconnect}
              style={{
                width: "100%",
                background: "none",
                border: `1px solid ${COLORS.line}`,
                color: COLORS.creamDim,
                borderRadius: 12,
                padding: "12px 0",
                fontSize: 13.5,
                cursor: "pointer",
              }}
            >
              Отключить кошелёк
            </button>
          </div>
        )}
      </div>
      <style>{`
        @keyframes slideUp { from { transform: translateY(24px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        @keyframes spin { to { transform: rotate(360deg) } }
      `}</style>
    </div>
  );
}

function Spinner() {
  return (
    <span
      style={{
        width: 14,
        height: 14,
        border: "2px solid rgba(26,19,5,0.3)",
        borderTopColor: "#1A1305",
        borderRadius: "50%",
        display: "inline-block",
        animation: "spin 0.7s linear infinite",
      }}
    />
  );
}

function ActionBtn({ icon: Icon, label }) {
  return (
    <button
      style={{
        flex: 1,
        background: COLORS.felt3,
        border: `1px solid ${COLORS.line}`,
        borderRadius: 12,
        padding: "12px 0",
        color: COLORS.cream,
        fontSize: 13,
        fontWeight: 500,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
      }}
    >
      <Icon size={15} color={COLORS.amber} />
      {label}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Game card grid
// ---------------------------------------------------------------------------

function GameCard({ game, onOpen }) {
  const Icon = game.icon;
  return (
    <button
      onClick={() => onOpen(game)}
      style={{
        background: GRADIENTS.card,
        border: `1px solid ${COLORS.line}`,
        borderRadius: RADIUS.lg,
        padding: SPACE.lg,
        textAlign: "left",
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        boxShadow: SHADOWS.card,
        transition: "transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease",
      }}
      onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.97)")}
      onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = SHADOWS.cardHover;
        e.currentTarget.style.borderColor = COLORS.lineLit;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = SHADOWS.card;
        e.currentTarget.style.borderColor = COLORS.line;
      }}
    >
      {/* Мягкое цветное свечение в углу — вместо плоского полупрозрачного круга */}
      <div
        style={{
          position: "absolute",
          top: -40,
          right: -40,
          width: 120,
          height: 120,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${game.accent} 0%, transparent 70%)`,
          opacity: 0.22,
          filter: "blur(2px)",
        }}
      />
      {/* Тонкая верхняя грань — придаёт карточке ощущение объёма */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 1,
          background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)",
        }}
      />
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: RADIUS.sm + 2,
          background: `linear-gradient(165deg, ${COLORS.felt3}, ${COLORS.felt2})`,
          border: `1px solid ${COLORS.line}`,
          boxShadow: SHADOWS.raised,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: SPACE.md,
        }}
      >
        <Icon size={19} color={game.accent} strokeWidth={2} />
      </div>
      <div
        style={{
          fontFamily: "'Fraunces', serif",
          fontSize: 18.5,
          fontWeight: 650,
          letterSpacing: -0.2,
          color: COLORS.cream,
          marginBottom: 4,
        }}
      >
        {game.name}
      </div>
      <div style={{ fontSize: 12, color: COLORS.creamDim, marginBottom: 12, lineHeight: 1.4 }}>
        {game.tagline}
      </div>
      <div
        style={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 11,
          color: COLORS.amberDim,
        }}
      >
        мин. {game.minBet} TON
      </div>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Dice — первая полностью рабочая игра
// ---------------------------------------------------------------------------
//
// ВАЖНО: расчёт результата здесь сделан на фронте (JS-копия server-side
// логики из dice_game.py) только для демонстрации интерфейса и анимации.
// В реальном проде ставка ВСЕГДА должна уходить на сервер, и именно сервер
// решает исход и списывает/начисляет баланс — никогда не доверяем фронту
// определение победителя, иначе игрок может подменить код в браузере
// и подкрутить себе выигрыш.

const HOUSE_EDGE = 0.01;
const MIN_WIN_CHANCE = 2;
const MAX_WIN_CHANCE = 98;

async function sha256Hex(text) {
  const enc = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacSha256Hex(key, message) {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(message));
  return new Uint8Array(sig);
}

async function rollClientSide(serverSeed, clientSeed, nonce) {
  const digestBytes = await hmacSha256Hex(serverSeed, `${clientSeed}:${nonce}`);
  const num =
    ((digestBytes[0] << 24) | (digestBytes[1] << 16) | (digestBytes[2] << 8) | digestBytes[3]) >>> 0;
  const scaled = num % 10000;
  return scaled / 100; // 0.00 .. 99.99
}

function calcWinChance(target, direction) {
  return direction === "over" ? 100 - target : target;
}

function calcMultiplier(target, direction) {
  const chance = calcWinChance(target, direction);
  if (chance < MIN_WIN_CHANCE || chance > MAX_WIN_CHANCE) return null;
  return Math.round((100 / chance) * (1 - HOUSE_EDGE) * 10000) / 10000;
}

function DiceSlider({ target, direction, onChange }) {
  const trackRef = useRef(null);

  const handlePointer = useCallback(
    (clientX) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      let pct = ((clientX - rect.left) / rect.width) * 100;
      pct = Math.max(MIN_WIN_CHANCE, Math.min(MAX_WIN_CHANCE, pct));
      // target и win-зона зависят от direction; здесь target == пороговая точка
      onChange(Math.round(pct * 100) / 100);
    },
    [onChange]
  );

  const winChance = calcWinChance(target, direction);
  const winStart = direction === "over" ? target : 0;
  const winWidth = direction === "over" ? 100 - target : target;

  return (
    <div style={{ padding: "6px 2px 18px" }}>
      <div
        ref={trackRef}
        onMouseDown={(e) => {
          handlePointer(e.clientX);
          const move = (ev) => handlePointer(ev.clientX);
          const up = () => {
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", up);
          };
          window.addEventListener("mousemove", move);
          window.addEventListener("mouseup", up);
        }}
        onTouchStart={(e) => handlePointer(e.touches[0].clientX)}
        onTouchMove={(e) => handlePointer(e.touches[0].clientX)}
        style={{
          position: "relative",
          height: 42,
          borderRadius: RADIUS.sm + 2,
          background: `linear-gradient(180deg, ${COLORS.feltDeep}, ${COLORS.felt3})`,
          cursor: "pointer",
          overflow: "hidden",
          border: `1px solid ${COLORS.line}`,
          boxShadow: SHADOWS.inset,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${winStart}%`,
            width: `${winWidth}%`,
            background:
              direction === "over"
                ? "linear-gradient(180deg, rgba(245,205,126,0.4), rgba(232,180,84,0.22))"
                : "linear-gradient(180deg, rgba(111,168,138,0.4), rgba(111,168,138,0.2))",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `calc(${target}% - 2px)`,
            width: 4,
            borderRadius: RADIUS.pill,
            background: COLORS.amberLight,
            boxShadow: `0 0 12px ${COLORS.amber}, 0 0 4px rgba(255,255,255,0.5)`,
          }}
        />
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 6,
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 10.5,
          color: COLORS.creamDim,
        }}
      >
        <span>0</span>
        <span>25</span>
        <span>50</span>
        <span>75</span>
        <span>99.99</span>
      </div>
    </div>
  );
}

function DiceGame({ game, wallet, onBack }) {
  const [target, setTarget] = useState(50);
  const [direction, setDirection] = useState("over");
  const [betAmount, setBetAmount] = useState(1);
  const [isRolling, setIsRolling] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [showFairness, setShowFairness] = useState(false);

  // provably fair seeds — в реальном проде server_seed живёт ТОЛЬКО на сервере,
  // здесь захардкожен для демонстрации механики проверки.
  const [serverSeed] = useState("demo_server_seed_7f3a9c1b2e8d4f60");
  const [serverSeedHash, setServerSeedHash] = useState("");
  const [clientSeed, setClientSeed] = useState(() => Math.random().toString(36).slice(2, 12));
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    sha256Hex(serverSeed).then(setServerSeedHash);
  }, [serverSeed]);

  const winChance = calcWinChance(target, direction);
  const multiplier = calcMultiplier(target, direction);
  const potentialPayout = multiplier ? (betAmount * multiplier).toFixed(4) : "—";

  const canPlay =
    (wallet.mode === "demo" || wallet.status === "connected") &&
    betAmount > 0 &&
    betAmount <= wallet.balance &&
    !isRolling &&
    multiplier !== null;

  const handleRoll = useCallback(async () => {
    if (!canPlay) return;
    setIsRolling(true);

    const result = await rollClientSide(serverSeed, clientSeed, nonce);
    const won = direction === "over" ? result > target : result < target;
    const payout = won ? betAmount * multiplier : 0;

    // Небольшая задержка для ощущения "броска", а не мгновенного скачка числа
    await new Promise((r) => setTimeout(r, 550));

    setLastResult({ result, won, payout, target, direction });
    setHistory((prev) => [{ result, won, payout, nonce }, ...prev.slice(0, 9)]);
    wallet.setBalance((b) => b - betAmount + payout);
    setNonce((n) => n + 1);
    setIsRolling(false);
  }, [canPlay, serverSeed, clientSeed, nonce, direction, target, betAmount, multiplier, wallet]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: GRADIENTS.feltBg,
        zIndex: 40,
        display: "flex",
        flexDirection: "column",
        fontFamily: "Inter, sans-serif",
        color: COLORS.cream,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 18px",
          borderBottom: `1px solid ${COLORS.line}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={onBack}
            style={{
              background: COLORS.felt2,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 10,
              width: 34,
              height: 34,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: COLORS.cream,
              cursor: "pointer",
            }}
          >
            <ChevronRight size={16} style={{ transform: "rotate(180deg)" }} />
          </button>
          <Dices size={18} color={game.accent} />
          <span style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>
            Dice
          </span>
        </div>
        <button
          onClick={() => setShowFairness(true)}
          style={{
            background: "none",
            border: "none",
            color: COLORS.creamDim,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: 11.5,
          }}
        >
          <ShieldCheck size={14} color={COLORS.amber} />
          Fairness
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "20px 18px" }}>
        {/* Результат последнего броска */}
        <div
          style={{
            textAlign: "center",
            marginBottom: 22,
            minHeight: 84,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isRolling ? (
            <div style={{ color: COLORS.creamDim, fontSize: 13 }}>
              <Spinner /> бросок…
            </div>
          ) : lastResult ? (
            <>
              <div
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 40,
                  fontWeight: 600,
                  color: lastResult.won ? COLORS.amber : COLORS.red,
                  lineHeight: 1,
                }}
              >
                {lastResult.result.toFixed(2)}
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: lastResult.won ? COLORS.amber : COLORS.red,
                  marginTop: 4,
                }}
              >
                {lastResult.won
                  ? `+${lastResult.payout.toFixed(4)} TON`
                  : `−${betAmount.toFixed(4)} TON`}
              </div>
            </>
          ) : (
            <div style={{ color: COLORS.creamDim, fontSize: 13 }}>
              Сделайте первую ставку
            </div>
          )}
        </div>

        {/* Слайдер выбора порога */}
        <DiceSlider target={target} direction={direction} onChange={setTarget} />

        {/* Переключатель направления */}
        <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
          {["under", "over"].map((d) => (
            <button
              key={d}
              onClick={() => setDirection(d)}
              style={{
                flex: 1,
                padding: "11px 0",
                borderRadius: 10,
                border: `1px solid ${direction === d ? COLORS.amber : COLORS.line}`,
                background: direction === d ? "rgba(226,166,64,0.12)" : COLORS.felt2,
                color: direction === d ? COLORS.amber : COLORS.creamDim,
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              {d === "under" ? "Меньше" : "Больше"} {target.toFixed(2)}
            </button>
          ))}
        </div>

        {/* Статы раунда */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 8,
            marginBottom: 20,
          }}
        >
          <StatBox label="Шанс" value={`${winChance.toFixed(2)}%`} />
          <StatBox label="Множитель" value={multiplier ? `x${multiplier}` : "—"} />
          <StatBox label="Выигрыш" value={`${potentialPayout}`} mono />
        </div>

        {/* Ставка */}
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 11,
              color: COLORS.creamDim,
              textTransform: "uppercase",
              letterSpacing: 0.5,
              marginBottom: 6,
            }}
          >
            Ставка, TON
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="number"
              value={betAmount}
              min={game.minBet}
              step={0.1}
              onChange={(e) => setBetAmount(parseFloat(e.target.value) || 0)}
              style={{
                flex: 1,
                background: COLORS.feltDeep,
                border: `1px solid ${COLORS.line}`,
                borderRadius: RADIUS.sm + 2,
                padding: "13px 14px",
                color: COLORS.cream,
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 15,
                fontWeight: 600,
                outline: "none",
                boxShadow: SHADOWS.inset,
              }}
            />
            {[0.5, 2, 5].map((mult) => (
              <button
                key={mult}
                onClick={() => setBetAmount((b) => Math.round(b * mult * 100) / 100)}
                style={{
                  background: GRADIENTS.card,
                  border: `1px solid ${COLORS.lineLit}`,
                  borderRadius: RADIUS.sm + 2,
                  padding: "0 13px",
                  color: COLORS.creamDim,
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: SHADOWS.raised,
                }}
              >
                {mult === 0.5 ? "½" : `x${mult}`}
              </button>
            ))}
          </div>
        </div>

        {/* История последних бросков */}
        {history.length > 0 && (
          <div style={{ display: "flex", gap: 6, marginBottom: 20, overflowX: "auto" }}>
            {history.map((h, i) => (
              <div
                key={i}
                style={{
                  flexShrink: 0,
                  padding: "5px 9px",
                  borderRadius: 8,
                  background: h.won ? "rgba(226,166,64,0.15)" : "rgba(194,69,59,0.15)",
                  color: h.won ? COLORS.amber : COLORS.red,
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 11.5,
                  fontWeight: 600,
                }}
              >
                {h.result.toFixed(2)}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Кнопка ставки */}
      <div style={{ padding: "12px 18px calc(16px + env(safe-area-inset-bottom))" }}>
        {wallet.mode === "real" && wallet.status !== "connected" ? (
          <div
            style={{
              textAlign: "center",
              color: COLORS.creamDim,
              fontSize: 13,
              padding: "14px 0",
            }}
          >
            Подключите кошелёк, чтобы делать ставки
          </div>
        ) : (
          <button
            onClick={handleRoll}
            disabled={!canPlay}
            style={{
              width: "100%",
              background: canPlay ? GRADIENTS.amberButton : COLORS.felt3,
              color: canPlay ? "#1A1305" : COLORS.creamDim,
              border: canPlay ? "none" : `1px solid ${COLORS.line}`,
              borderRadius: RADIUS.md,
              padding: "16px 0",
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 0.2,
              boxShadow: canPlay ? SHADOWS.amberGlow : "none",
              cursor: canPlay ? "pointer" : "default",
              transition: "box-shadow 0.15s ease, transform 0.1s ease",
            }}
            onMouseDown={(e) => canPlay && (e.currentTarget.style.transform = "scale(0.98)")}
            onMouseUp={(e) => canPlay && (e.currentTarget.style.transform = "scale(1)")}
          >
            {betAmount > wallet.balance ? "Недостаточно средств" : "Бросить кости"}
          </button>
        )}
      </div>

      {showFairness && (
        <FairnessModal
          serverSeedHash={serverSeedHash}
          clientSeed={clientSeed}
          onChangeClientSeed={setClientSeed}
          nonce={nonce}
          onClose={() => setShowFairness(false)}
        />
      )}
    </div>
  );
}

function StatBox({ label, value, mono }) {
  return (
    <div
      style={{
        background: GRADIENTS.card,
        border: `1px solid ${COLORS.line}`,
        borderRadius: RADIUS.sm + 2,
        padding: "11px 8px",
        textAlign: "center",
        boxShadow: SHADOWS.raised,
      }}
    >
      <div style={{ fontSize: 10, color: COLORS.creamDim, marginBottom: 4, letterSpacing: 0.2 }}>{label}</div>
      <div
        style={{
          fontFamily: mono ? "'IBM Plex Mono', monospace" : "Inter, sans-serif",
          fontSize: 14.5,
          fontWeight: 700,
          color: COLORS.cream,
        }}
      >
        {value}
      </div>
    </div>
  );
}

function FairnessModal({ serverSeedHash, clientSeed, onChangeClientSeed, nonce, onClose }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        display: "flex",
        alignItems: "flex-end",
      }}
    >
      <div
        onClick={onClose}
        style={{ position: "absolute", inset: 0, background: "rgba(5,12,9,0.7)" }}
      />
      <div
        style={{
          position: "relative",
          width: "100%",
          background: COLORS.felt2,
          borderTop: `1px solid ${COLORS.line}`,
          borderRadius: "20px 20px 0 0",
          padding: "20px 18px 28px",
          fontFamily: "Inter, sans-serif",
          color: COLORS.cream,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <span style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>
            Provably Fair
          </span>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", color: COLORS.creamDim, cursor: "pointer" }}
          >
            <X size={20} />
          </button>
        </div>

        <FairRow label="Server seed (hash)" value={serverSeedHash} />
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: COLORS.creamDim, marginBottom: 5 }}>
            Client seed (можно изменить)
          </div>
          <input
            value={clientSeed}
            onChange={(e) => onChangeClientSeed(e.target.value)}
            style={{
              width: "100%",
              background: COLORS.felt3,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 8,
              padding: "9px 12px",
              color: COLORS.cream,
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 12.5,
              outline: "none",
            }}
          />
        </div>
        <FairRow label="Nonce (номер следующего раунда)" value={String(nonce)} />

        <p style={{ color: COLORS.creamDim, fontSize: 12, lineHeight: 1.5, marginTop: 14 }}>
          Хэш server seed опубликован до того, как вы делаете ставку. После
          смены seed настоящий server seed раскрывается, и можно сверить, что
          его sha256 совпадает с этим хэшем — значит результат не подменили
          задним числом.
        </p>
      </div>
    </div>
  );
}

function FairRow({ label, value }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 11, color: COLORS.creamDim, marginBottom: 5 }}>{label}</div>
      <div
        style={{
          background: COLORS.felt3,
          border: `1px solid ${COLORS.line}`,
          borderRadius: 8,
          padding: "9px 12px",
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 11.5,
          color: COLORS.cream,
          wordBreak: "break-all",
        }}
      >
        {value}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Mines — поле 5x5, нарастающий множитель за каждую безопасную клетку.
// Математика идентична серверной версии (mines_game.py): расстановка мин
// через Fisher-Yates на детерминированном HMAC-потоке, множитель через
// гипергеометрическую вероятность. Сервер на проде — источник истины,
// здесь JS-копия для интерфейса и анимации, как и в Dice.
// ---------------------------------------------------------------------------

const MINES_GRID_SIZE = 25;
const MINES_HOUSE_EDGE = 0.01;

async function minesByteStream(serverSeed, clientSeed, nonce, length) {
  const out = [];
  let counter = 0;
  while (out.length < length) {
    const bytes = await hmacSha256Hex(serverSeed, `${clientSeed}:${nonce}:${counter}`);
    out.push(...bytes);
    counter += 1;
  }
  return out.slice(0, length);
}

async function generateMinePositions(serverSeed, clientSeed, nonce, minesCount) {
  const positions = Array.from({ length: MINES_GRID_SIZE }, (_, i) => i);
  const randBytes = await minesByteStream(serverSeed, clientSeed, nonce, MINES_GRID_SIZE * 4);

  for (let i = MINES_GRID_SIZE - 1; i > 0; i--) {
    const b0 = randBytes[i * 4];
    const b1 = randBytes[i * 4 + 1];
    const b2 = randBytes[i * 4 + 2];
    const b3 = randBytes[i * 4 + 3];
    const randVal = ((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0;
    const j = randVal % (i + 1);
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  return new Set(positions.slice(0, minesCount));
}

function minesCalcMultiplier(minesCount, openedCount) {
  if (openedCount === 0) return 1.0;
  const safe = MINES_GRID_SIZE - minesCount;
  if (openedCount > safe) return null;

  let probability = 1.0;
  for (let i = 0; i < openedCount; i++) {
    probability *= (safe - i) / (MINES_GRID_SIZE - i);
  }
  const fairMultiplier = 1 / probability;
  return Math.round(fairMultiplier * (1 - MINES_HOUSE_EDGE) * 10000) / 10000;
}

function MinesGame({ game, wallet, onBack }) {
  const [minesCount, setMinesCount] = useState(5);
  const [betAmount, setBetAmount] = useState(1);
  const [phase, setPhase] = useState("idle"); // idle | playing | busted | cashed
  const [minePositions, setMinePositions] = useState(null); // Set, известен фронту только после раскрытия
  const [revealed, setRevealed] = useState({}); // { cellIndex: "safe" | "mine" }
  const [openedCount, setOpenedCount] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [showFairness, setShowFairness] = useState(false);

  const [serverSeed] = useState("demo_mines_server_seed_9b1c4e7a");
  const [serverSeedHash, setServerSeedHash] = useState("");
  const [clientSeed, setClientSeed] = useState(() => Math.random().toString(36).slice(2, 12));

  useEffect(() => {
    sha256Hex(serverSeed).then(setServerSeedHash);
  }, [serverSeed]);

  const currentMultiplier = minesCalcMultiplier(minesCount, openedCount);
  const potentialPayout = currentMultiplier ? (betAmount * currentMultiplier).toFixed(4) : "—";
  const nextMultiplier = minesCalcMultiplier(minesCount, openedCount + 1);

  const canStart =
    (wallet.mode === "demo" || wallet.status === "connected") &&
    betAmount > 0 &&
    betAmount <= wallet.balance &&
    phase === "idle";

  const startRound = useCallback(async () => {
    if (!canStart) return;
    const positions = await generateMinePositions(serverSeed, clientSeed, nonce, minesCount);
    setMinePositions(positions);
    setRevealed({});
    setOpenedCount(0);
    setPhase("playing");
    wallet.setBalance((b) => b - betAmount);
  }, [canStart, serverSeed, clientSeed, nonce, minesCount, betAmount, wallet]);

  const openCell = useCallback(
    (cellIndex) => {
      if (phase !== "playing" || revealed[cellIndex] !== undefined) return;

      const isMine = minePositions.has(cellIndex);
      if (isMine) {
        // Раскрываем все мины сразу — даём увидеть честную расстановку
        const allMines = {};
        minePositions.forEach((p) => {
          allMines[p] = "mine";
        });
        setRevealed((prev) => ({ ...prev, ...allMines, [cellIndex]: "mine" }));
        setPhase("busted");
      } else {
        const newCount = openedCount + 1;
        setRevealed((prev) => ({ ...prev, [cellIndex]: "safe" }));
        setOpenedCount(newCount);

        const safe = MINES_GRID_SIZE - minesCount;
        if (newCount === safe) {
          // Открыты все безопасные клетки — авто-кэшаут на максимальном множителе
          const finalMult = minesCalcMultiplier(minesCount, newCount);
          wallet.setBalance((b) => b + betAmount * finalMult);
          setPhase("cashed");
        }
      }
    },
    [phase, revealed, minePositions, openedCount, minesCount, betAmount, wallet]
  );

  const cashOut = useCallback(() => {
    if (phase !== "playing" || openedCount === 0) return;
    const mult = minesCalcMultiplier(minesCount, openedCount);
    wallet.setBalance((b) => b + betAmount * mult);
    setPhase("cashed");
  }, [phase, openedCount, minesCount, betAmount, wallet]);

  const newRound = useCallback(() => {
    setPhase("idle");
    setMinePositions(null);
    setRevealed({});
    setOpenedCount(0);
    setNonce((n) => n + 1);
  }, []);

  const cells = Array.from({ length: MINES_GRID_SIZE }, (_, i) => i);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: GRADIENTS.feltBg,
        zIndex: 40,
        display: "flex",
        flexDirection: "column",
        fontFamily: "Inter, sans-serif",
        color: COLORS.cream,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 18px",
          borderBottom: `1px solid ${COLORS.line}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={onBack}
            style={{
              background: COLORS.felt2,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 10,
              width: 34,
              height: 34,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: COLORS.cream,
              cursor: "pointer",
            }}
          >
            <ChevronRight size={16} style={{ transform: "rotate(180deg)" }} />
          </button>
          <Bomb size={18} color={game.accent} />
          <span style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>
            Mines
          </span>
        </div>
        <button
          onClick={() => setShowFairness(true)}
          style={{
            background: "none",
            border: "none",
            color: COLORS.creamDim,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: 11.5,
          }}
        >
          <ShieldCheck size={14} color={COLORS.amber} />
          Fairness
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "18px 18px 8px" }}>
        {/* Текущий множитель / потенциальный выигрыш */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: SPACE.lg,
            padding: "14px 16px",
            background: GRADIENTS.card,
            border: `1px solid ${COLORS.line}`,
            borderRadius: RADIUS.md,
            boxShadow: SHADOWS.raised,
          }}
        >
          <div>
            <div style={{ fontSize: 10.5, color: COLORS.creamDim, marginBottom: 2 }}>
              Текущий множитель
            </div>
            <div
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 19,
                fontWeight: 700,
                color: COLORS.amber,
              }}
            >
              x{currentMultiplier.toFixed(4)}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10.5, color: COLORS.creamDim, marginBottom: 2 }}>
              К выплате
            </div>
            <div
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 19,
                fontWeight: 700,
                color: COLORS.cream,
              }}
            >
              {potentialPayout}
            </div>
          </div>
        </div>

        {/* Сетка 5x5 */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, 1fr)",
            gap: 7,
            marginBottom: 18,
          }}
        >
          {cells.map((cellIndex) => {
            const state = revealed[cellIndex];
            const isClickable = phase === "playing" && state === undefined;
            return (
              <button
                key={cellIndex}
                onClick={() => openCell(cellIndex)}
                disabled={!isClickable}
                style={{
                  aspectRatio: "1",
                  borderRadius: RADIUS.sm + 2,
                  border: `1px solid ${
                    state === "mine" ? COLORS.red : state === "safe" ? COLORS.amber : COLORS.line
                  }`,
                  background:
                    state === "mine"
                      ? `linear-gradient(165deg, rgba(216,92,80,0.28), rgba(156,58,48,0.18))`
                      : state === "safe"
                      ? `linear-gradient(165deg, rgba(245,205,126,0.26), rgba(184,130,31,0.14))`
                      : GRADIENTS.card,
                  boxShadow: state ? SHADOWS.raised : SHADOWS.card,
                  cursor: isClickable ? "pointer" : "default",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                  transition: "transform 0.1s, box-shadow 0.15s",
                  animation: state ? "popIn 0.22s ease-out" : "none",
                }}
                onMouseDown={(e) => {
                  if (isClickable) e.currentTarget.style.transform = "scale(0.92)";
                }}
                onMouseUp={(e) => {
                  e.currentTarget.style.transform = "scale(1)";
                }}
              >
                {state === "mine" ? (
                  <Bomb size={16} color={COLORS.red} />
                ) : state === "safe" ? (
                  <Coins size={15} color={COLORS.amber} />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Выбор количества мин — только до старта раунда */}
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 11,
              color: COLORS.creamDim,
              textTransform: "uppercase",
              letterSpacing: 0.5,
              marginBottom: 8,
            }}
          >
            Количество мин: {minesCount}
          </div>
          <input
            type="range"
            min={1}
            max={24}
            value={minesCount}
            disabled={phase === "playing"}
            onChange={(e) => setMinesCount(parseInt(e.target.value, 10))}
            style={{ width: "100%", accentColor: COLORS.amber }}
          />
        </div>

        {/* Ставка — только до старта */}
        {phase === "idle" && (
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 11,
                color: COLORS.creamDim,
                textTransform: "uppercase",
                letterSpacing: 0.5,
                marginBottom: 6,
              }}
            >
              Ставка, TON
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="number"
                value={betAmount}
                min={game.minBet}
                step={0.1}
                onChange={(e) => setBetAmount(parseFloat(e.target.value) || 0)}
                style={{
                  flex: 1,
                  background: COLORS.feltDeep,
                  border: `1px solid ${COLORS.line}`,
                  borderRadius: RADIUS.sm + 2,
                  padding: "13px 14px",
                  color: COLORS.cream,
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 15,
                  fontWeight: 600,
                  outline: "none",
                  boxShadow: SHADOWS.inset,
                }}
              />
              {[0.5, 2, 5].map((mult) => (
                <button
                  key={mult}
                  onClick={() => setBetAmount((b) => Math.round(b * mult * 100) / 100)}
                  style={{
                    background: GRADIENTS.card,
                    border: `1px solid ${COLORS.lineLit}`,
                    borderRadius: RADIUS.sm + 2,
                    padding: "0 13px",
                    color: COLORS.creamDim,
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: SHADOWS.raised,
                  }}
                >
                  {mult === 0.5 ? "½" : `x${mult}`}
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === "busted" && (
          <div
            style={{
              textAlign: "center",
              color: COLORS.red,
              fontWeight: 600,
              fontSize: 14,
              marginBottom: 12,
            }}
          >
            Мина! Раунд завершён, ставка {betAmount.toFixed(2)} TON потеряна
          </div>
        )}
        {phase === "cashed" && (
          <div
            style={{
              textAlign: "center",
              color: COLORS.amber,
              fontWeight: 600,
              fontSize: 14,
              marginBottom: 12,
            }}
          >
            Забрано {(betAmount * currentMultiplier).toFixed(4)} TON
          </div>
        )}
      </div>

      {/* Кнопки действий */}
      <div style={{ padding: "12px 18px calc(16px + env(safe-area-inset-bottom))" }}>
        {wallet.mode === "real" && wallet.status !== "connected" ? (
          <div style={{ textAlign: "center", color: COLORS.creamDim, fontSize: 13, padding: "14px 0" }}>
            Подключите кошелёк, чтобы делать ставки
          </div>
        ) : phase === "idle" ? (
          <button
            onClick={startRound}
            disabled={!canStart}
            style={{
              width: "100%",
              background: canStart ? GRADIENTS.amberButton : COLORS.felt3,
              color: canStart ? "#1A1305" : COLORS.creamDim,
              border: canStart ? "none" : `1px solid ${COLORS.line}`,
              borderRadius: RADIUS.md,
              padding: "16px 0",
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 0.2,
              boxShadow: canStart ? SHADOWS.amberGlow : "none",
              cursor: canStart ? "pointer" : "default",
              transition: "box-shadow 0.15s ease, transform 0.1s ease",
            }}
          >
            {betAmount > wallet.balance ? "Недостаточно средств" : "Начать раунд"}
          </button>
        ) : phase === "playing" ? (
          <button
            onClick={cashOut}
            disabled={openedCount === 0}
            style={{
              width: "100%",
              background: openedCount > 0 ? GRADIENTS.amberButton : COLORS.felt3,
              color: openedCount > 0 ? "#1A1305" : COLORS.creamDim,
              border: openedCount > 0 ? "none" : `1px solid ${COLORS.line}`,
              borderRadius: RADIUS.md,
              padding: "16px 0",
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 0.2,
              boxShadow: openedCount > 0 ? SHADOWS.amberGlow : "none",
              cursor: openedCount > 0 ? "pointer" : "default",
              transition: "box-shadow 0.15s ease, transform 0.1s ease",
            }}
          >
            {openedCount > 0
              ? `Забрать ${potentialPayout} TON (x${currentMultiplier.toFixed(2)})`
              : "Откройте клетку"}
          </button>
        ) : (
          <button
            onClick={newRound}
            style={{
              width: "100%",
              background: GRADIENTS.amberButton,
              color: "#1A1305",
              border: "none",
              borderRadius: RADIUS.md,
              padding: "16px 0",
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 0.2,
              boxShadow: SHADOWS.amberGlow,
              cursor: "pointer",
            }}
          >
            Новый раунд
          </button>
        )}
      </div>

      {showFairness && (
        <FairnessModal
          serverSeedHash={serverSeedHash}
          clientSeed={clientSeed}
          onChangeClientSeed={setClientSeed}
          nonce={nonce}
          onClose={() => setShowFairness(false)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Blackjack 21 — shoe из 6 колод, дилер стоит на любых 17, Hit/Stand/Double/
// Insurance. Математика идентична серверной версии (blackjack_game.py):
// Fisher-Yates на детерминированном HMAC-потоке для shoe, те же правила
// расчёта выплат. Split НЕ включён в эту версию интерфейса — логика для
// него готова на бэкенде (blackjack_game.py), но безопасное управление
// несколькими одновременными руками в UI стоит сделать отдельным шагом,
// чтобы не множить риск ошибок состояния сразу во всех направлениях.
// ---------------------------------------------------------------------------

const BJ_NUM_DECKS = 6;
const BJ_SHOE_SIZE = BJ_NUM_DECKS * 52;
const BJ_PENETRATION = 0.25;
const BJ_RANKS = ["2","3","4","5","6","7","8","9","10","J","Q","K","A"];
const BJ_SUITS = ["S","H","D","C"];

function buildFreshShoe() {
  const shoe = [];
  for (let d = 0; d < BJ_NUM_DECKS; d++) {
    for (const rank of BJ_RANKS) {
      for (const suit of BJ_SUITS) {
        shoe.push([rank, suit]);
      }
    }
  }
  return shoe;
}

async function bjByteStream(serverSeed, clientSeed, nonce, length) {
  const out = [];
  let counter = 0;
  while (out.length < length) {
    const bytes = await hmacSha256Hex(serverSeed, `${clientSeed}:${nonce}:${counter}`);
    out.push(...bytes);
    counter += 1;
  }
  return out.slice(0, length);
}

async function shuffleShoe(serverSeed, clientSeed, nonce) {
  const shoe = buildFreshShoe();
  const n = shoe.length;
  const randBytes = await bjByteStream(serverSeed, clientSeed, nonce, n * 4);

  for (let i = n - 1; i > 0; i--) {
    const b0 = randBytes[i * 4], b1 = randBytes[i * 4 + 1], b2 = randBytes[i * 4 + 2], b3 = randBytes[i * 4 + 3];
    const randVal = ((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0;
    const j = randVal % (i + 1);
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  return shoe;
}

function cardValue(rank) {
  if (rank === "J" || rank === "Q" || rank === "K") return 10;
  if (rank === "A") return 11;
  return parseInt(rank, 10);
}

function handValue(cards) {
  let total = cards.reduce((sum, [r]) => sum + cardValue(r), 0);
  let aces = cards.filter(([r]) => r === "A").length;
  let softAces = aces;
  while (total > 21 && softAces > 0) {
    total -= 10;
    softAces -= 1;
  }
  return { total, isSoft: softAces > 0 };
}

function isBlackjack(cards) {
  return cards.length === 2 && handValue(cards).total === 21;
}

function isBust(cards) {
  return handValue(cards).total > 21;
}

function settleHand(playerCards, dealerCards, bet, doubled) {
  const effectiveBet = doubled ? bet * 2 : bet;
  const playerBj = isBlackjack(playerCards) && !doubled;
  const dealerBj = isBlackjack(dealerCards);

  if (isBust(playerCards)) {
    return { outcome: "player_bust", payout: 0, profit: -effectiveBet };
  }
  if (playerBj && dealerBj) return { outcome: "push", payout: effectiveBet, profit: 0 };
  if (playerBj) {
    const payout = effectiveBet + effectiveBet * 1.5;
    return { outcome: "player_blackjack", payout, profit: payout - effectiveBet };
  }
  if (dealerBj) return { outcome: "dealer_blackjack", payout: 0, profit: -effectiveBet };
  if (isBust(dealerCards)) return { outcome: "dealer_bust", payout: effectiveBet * 2, profit: effectiveBet };

  const playerTotal = handValue(playerCards).total;
  const dealerTotal = handValue(dealerCards).total;
  if (playerTotal > dealerTotal) return { outcome: "player_win", payout: effectiveBet * 2, profit: effectiveBet };
  if (playerTotal < dealerTotal) return { outcome: "dealer_win", payout: 0, profit: -effectiveBet };
  return { outcome: "push", payout: effectiveBet, profit: 0 };
}

const SUIT_SYMBOLS = { S: "♠", H: "♥", D: "♦", C: "♣" };

function PlayingCard({ card, hidden }) {
  if (hidden || !card) {
    return (
      <div
        style={{
          width: 48,
          height: 68,
          borderRadius: RADIUS.sm,
          background: `linear-gradient(155deg, ${COLORS.felt3} 0%, ${COLORS.felt2} 100%)`,
          border: `1px solid ${COLORS.lineLit}`,
          boxShadow: SHADOWS.raised,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          animation: "popIn 0.2s ease-out",
        }}
      >
        {hidden && (
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              border: `2px solid ${COLORS.amberDim}`,
              boxShadow: "0 0 8px rgba(232,180,84,0.25)",
            }}
          />
        )}
      </div>
    );
  }
  const [rank, suit] = card;
  const isRed = suit === "H" || suit === "D";
  return (
    <div
      style={{
        width: 48,
        height: 68,
        borderRadius: RADIUS.sm,
        background: `linear-gradient(155deg, #FFFCF5 0%, ${COLORS.cream} 60%, #E9E0CC 100%)`,
        border: "1px solid rgba(0,0,0,0.15)",
        boxShadow: "0 1px 0 rgba(255,255,255,0.6) inset, 0 6px 14px -4px rgba(0,0,0,0.45)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: isRed ? COLORS.redDeep : "#16261F",
        fontFamily: "'IBM Plex Mono', monospace",
        fontWeight: 700,
        lineHeight: 1.1,
        animation: "popIn 0.22s ease-out",
      }}
    >
      <div style={{ fontSize: 16 }}>{rank}</div>
      <div style={{ fontSize: 16 }}>{SUIT_SYMBOLS[suit]}</div>
    </div>
  );
}

function BlackjackGame({ game, wallet, onBack }) {
  const [betAmount, setBetAmount] = useState(1);
  const [phase, setPhase] = useState("betting"); // betting | playing | dealer | settled
  const [playerCards, setPlayerCards] = useState([]);
  const [dealerCards, setDealerCards] = useState([]);
  const [dealerHidden, setDealerHidden] = useState(true);
  const [doubled, setDoubled] = useState(false);
  const [insuranceBet, setInsuranceBet] = useState(0);
  const [insuranceOffered, setInsuranceOffered] = useState(false);
  const [insuranceDeclined, setInsuranceDeclined] = useState(false);
  const [result, setResult] = useState(null);
  const [nonce, setNonce] = useState(0);
  const [showFairness, setShowFairness] = useState(false);

  const shoeRef = useRef([]);
  const shoeIdxRef = useRef(0);

  const [serverSeed] = useState("demo_bj_server_seed_3f8a1d6c9e2b");
  const [serverSeedHash, setServerSeedHash] = useState("");
  const [clientSeed, setClientSeed] = useState(() => Math.random().toString(36).slice(2, 12));

  useEffect(() => {
    sha256Hex(serverSeed).then(setServerSeedHash);
  }, [serverSeed]);

  const ensureShoe = useCallback(async () => {
    const remaining = shoeRef.current.length - shoeIdxRef.current;
    if (shoeRef.current.length === 0 || remaining < BJ_SHOE_SIZE * BJ_PENETRATION) {
      shoeRef.current = await shuffleShoe(serverSeed, clientSeed, nonce);
      shoeIdxRef.current = 0;
      setNonce((n) => n + 1);
    }
  }, [serverSeed, clientSeed, nonce]);

  const drawCard = useCallback(() => {
    const card = shoeRef.current[shoeIdxRef.current];
    shoeIdxRef.current += 1;
    return card;
  }, []);

  const canBet =
    (wallet.mode === "demo" || wallet.status === "connected") &&
    betAmount > 0 &&
    betAmount <= wallet.balance &&
    phase === "betting";

  const dealRound = useCallback(async () => {
    if (!canBet) return;
    await ensureShoe();

    const pCards = [drawCard(), drawCard()];
    const dCards = [drawCard(), drawCard()];

    wallet.setBalance((b) => b - betAmount);
    setPlayerCards(pCards);
    setDealerCards(dCards);
    setDealerHidden(true);
    setDoubled(false);
    setInsuranceBet(0);
    setInsuranceDeclined(false);
    setResult(null);

    const dealerUpcardIsAce = dCards[0][0] === "A";
    setInsuranceOffered(dealerUpcardIsAce);

    if (isBlackjack(pCards) || isBlackjack(dCards)) {
      // Сразу раскрываем и считаем — на блэкджеке действий нет
      setDealerHidden(false);
      const res = settleHand(pCards, dCards, betAmount, false);
      wallet.setBalance((b) => b + res.payout);
      setResult(res);
      setPhase("settled");
    } else {
      setPhase(dealerUpcardIsAce ? "insurance" : "playing");
    }
  }, [canBet, ensureShoe, drawCard, betAmount, wallet]);

  const resolveDealerAndSettle = useCallback(
    (finalPlayerCards, isDoubled) => {
      setDealerHidden(false);
      let dCards = [...dealerCards];
      while (handValue(dCards).total < 17) {
        dCards.push(drawCard());
      }
      setDealerCards(dCards);
      const res = settleHand(finalPlayerCards, dCards, betAmount, isDoubled);
      wallet.setBalance((b) => b + res.payout);
      setResult(res);
      setPhase("settled");
    },
    [dealerCards, drawCard, betAmount, wallet]
  );

  const handleHit = useCallback(() => {
    if (phase !== "playing") return;
    const newCards = [...playerCards, drawCard()];
    setPlayerCards(newCards);
    if (isBust(newCards)) {
      resolveDealerAndSettle(newCards, false);
    }
  }, [phase, playerCards, drawCard, resolveDealerAndSettle]);

  const handleStand = useCallback(() => {
    if (phase !== "playing") return;
    resolveDealerAndSettle(playerCards, false);
  }, [phase, playerCards, resolveDealerAndSettle]);

  const handleDouble = useCallback(() => {
    if (phase !== "playing" || playerCards.length !== 2 || betAmount > wallet.balance) return;
    wallet.setBalance((b) => b - betAmount); // вторая половина ставки
    setDoubled(true);
    const newCards = [...playerCards, drawCard()];
    setPlayerCards(newCards);
    resolveDealerAndSettle(newCards, true);
  }, [phase, playerCards, betAmount, wallet, drawCard, resolveDealerAndSettle]);

  const handleInsuranceDecision = useCallback(
    (takeInsurance) => {
      const insAmount = takeInsurance ? betAmount / 2 : 0;
      if (takeInsurance) {
        wallet.setBalance((b) => b - insAmount);
        setInsuranceBet(insAmount);
      } else {
        setInsuranceDeclined(true);
      }

      // Проверяем dealer blackjack сразу после решения по страховке
      if (isBlackjack(dealerCards)) {
        setDealerHidden(false);
        const handRes = settleHand(playerCards, dealerCards, betAmount, false);
        const insPayout = takeInsurance ? insAmount * 3 : 0; // 2:1 + возврат ставки страховки
        wallet.setBalance((b) => b + handRes.payout + insPayout);
        setResult({ ...handRes, insurancePayout: insPayout });
        setPhase("settled");
      } else {
        setPhase("playing");
      }
    },
    [betAmount, dealerCards, playerCards, wallet]
  );

  const newRound = useCallback(() => {
    setPhase("betting");
    setPlayerCards([]);
    setDealerCards([]);
    setResult(null);
    setInsuranceOffered(false);
  }, []);

  const playerTotal = handValue(playerCards);
  const dealerVisibleCards = dealerCards.length === 0 ? [] : dealerHidden ? [dealerCards[0]] : dealerCards;
  const dealerTotal = dealerHidden || dealerCards.length === 0 ? null : handValue(dealerCards);

  const outcomeLabels = {
    player_blackjack: { text: "Блэкджек! Выигрыш 3:2", color: COLORS.amber },
    player_win: { text: "Вы выиграли", color: COLORS.amber },
    dealer_bust: { text: "Дилер перебрал — вы выиграли", color: COLORS.amber },
    push: { text: "Ничья — ставка возвращена", color: COLORS.creamDim },
    player_bust: { text: "Перебор — вы проиграли", color: COLORS.red },
    dealer_win: { text: "Дилер выиграл", color: COLORS.red },
    dealer_blackjack: { text: "Блэкджек дилера", color: COLORS.red },
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: GRADIENTS.feltBg,
        zIndex: 40,
        display: "flex",
        flexDirection: "column",
        fontFamily: "Inter, sans-serif",
        color: COLORS.cream,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 18px",
          borderBottom: `1px solid ${COLORS.line}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={onBack}
            style={{
              background: COLORS.felt2,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 10,
              width: 34,
              height: 34,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: COLORS.cream,
              cursor: "pointer",
            }}
          >
            <ChevronRight size={16} style={{ transform: "rotate(180deg)" }} />
          </button>
          <span style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>
            Blackjack 21
          </span>
        </div>
        <button
          onClick={() => setShowFairness(true)}
          style={{
            background: "none",
            border: "none",
            color: COLORS.creamDim,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: 11.5,
          }}
        >
          <ShieldCheck size={14} color={COLORS.amber} />
          Fairness
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "18px 18px 8px" }}>
        {/* Рука дилера */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: 11, color: COLORS.creamDim, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
            Дилер {dealerTotal ? `· ${dealerTotal.total}${dealerTotal.isSoft ? " (мягкие)" : ""}` : ""}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {dealerVisibleCards.map((c, i) => (
              <PlayingCard key={i} card={c} />
            ))}
            {dealerHidden && dealerCards.length > 1 && <PlayingCard hidden />}
          </div>
        </div>

        {/* Рука игрока */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, color: COLORS.creamDim, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
            Вы {playerCards.length > 0 ? `· ${playerTotal.total}${playerTotal.isSoft ? " (мягкие)" : ""}` : ""}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {playerCards.map((c, i) => (
              <PlayingCard key={i} card={c} />
            ))}
          </div>
        </div>

        {/* Результат раунда */}
        {result && (
          <div
            style={{
              textAlign: "center",
              padding: "12px 0",
              marginBottom: 14,
              fontWeight: 600,
              fontSize: 14.5,
              color: outcomeLabels[result.outcome]?.color || COLORS.cream,
            }}
          >
            {outcomeLabels[result.outcome]?.text || result.outcome}
            {result.insurancePayout > 0 && (
              <div style={{ fontSize: 12, color: COLORS.creamDim, marginTop: 4 }}>
                + страховка {result.insurancePayout.toFixed(2)} TON
              </div>
            )}
          </div>
        )}

        {/* Страховка */}
        {phase === "insurance" && !insuranceDeclined && (
          <div
            style={{
              background: COLORS.felt2,
              border: `1px solid ${COLORS.line}`,
              borderRadius: 12,
              padding: 14,
              marginBottom: 16,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 13, marginBottom: 10 }}>
              У дилера открытый Ас — взять страховку за {(betAmount / 2).toFixed(2)} TON?
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => handleInsuranceDecision(true)}
                style={{
                  flex: 1,
                  padding: "10px 0",
                  borderRadius: 10,
                  border: `1px solid ${COLORS.amber}`,
                  background: "rgba(226,166,64,0.12)",
                  color: COLORS.amber,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Взять
              </button>
              <button
                onClick={() => handleInsuranceDecision(false)}
                style={{
                  flex: 1,
                  padding: "10px 0",
                  borderRadius: 10,
                  border: `1px solid ${COLORS.line}`,
                  background: "none",
                  color: COLORS.creamDim,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Отказаться
              </button>
            </div>
          </div>
        )}

        {/* Ставка перед раздачей */}
        {phase === "betting" && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: COLORS.creamDim, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
              Ставка, TON
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="number"
                value={betAmount}
                min={game.minBet}
                step={0.5}
                onChange={(e) => setBetAmount(parseFloat(e.target.value) || 0)}
                style={{
                  flex: 1,
                  background: COLORS.feltDeep,
                  border: `1px solid ${COLORS.line}`,
                  borderRadius: RADIUS.sm + 2,
                  padding: "13px 14px",
                  color: COLORS.cream,
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 15,
                  fontWeight: 600,
                  outline: "none",
                  boxShadow: SHADOWS.inset,
                }}
              />
              {[0.5, 2, 5].map((mult) => (
                <button
                  key={mult}
                  onClick={() => setBetAmount((b) => Math.round(b * mult * 100) / 100)}
                  style={{
                    background: GRADIENTS.card,
                    border: `1px solid ${COLORS.lineLit}`,
                    borderRadius: RADIUS.sm + 2,
                    padding: "0 13px",
                    color: COLORS.creamDim,
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: SHADOWS.raised,
                  }}
                >
                  {mult === 0.5 ? "½" : `x${mult}`}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Кнопки действий */}
      <div style={{ padding: "12px 18px calc(16px + env(safe-area-inset-bottom))" }}>
        {wallet.mode === "real" && wallet.status !== "connected" ? (
          <div style={{ textAlign: "center", color: COLORS.creamDim, fontSize: 13, padding: "14px 0" }}>
            Подключите кошелёк, чтобы делать ставки
          </div>
        ) : phase === "betting" ? (
          <button
            onClick={dealRound}
            disabled={!canBet}
            style={{
              width: "100%",
              background: canBet ? GRADIENTS.amberButton : COLORS.felt3,
              color: canBet ? "#1A1305" : COLORS.creamDim,
              border: canBet ? "none" : `1px solid ${COLORS.line}`,
              borderRadius: RADIUS.md,
              padding: "16px 0",
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 0.2,
              boxShadow: canBet ? SHADOWS.amberGlow : "none",
              cursor: canBet ? "pointer" : "default",
              transition: "box-shadow 0.15s ease",
            }}
          >
            {betAmount > wallet.balance ? "Недостаточно средств" : "Сдать карты"}
          </button>
        ) : phase === "playing" ? (
          <div style={{ display: "flex", gap: SPACE.sm }}>
            <button
              onClick={handleHit}
              style={{
                flex: 1,
                padding: "15px 0",
                borderRadius: RADIUS.md,
                border: "none",
                background: GRADIENTS.amberButton,
                color: "#1A1305",
                fontWeight: 700,
                fontSize: 14,
                letterSpacing: 0.2,
                boxShadow: SHADOWS.amberGlowSoft,
                cursor: "pointer",
              }}
            >
              Hit
            </button>
            <button
              onClick={handleStand}
              style={{
                flex: 1,
                padding: "15px 0",
                borderRadius: RADIUS.md,
                border: `1px solid ${COLORS.lineLit}`,
                background: GRADIENTS.card,
                color: COLORS.cream,
                fontWeight: 700,
                fontSize: 14,
                boxShadow: SHADOWS.raised,
                cursor: "pointer",
              }}
            >
              Stand
            </button>
            {playerCards.length === 2 && betAmount <= wallet.balance && (
              <button
                onClick={handleDouble}
                style={{
                  flex: 1,
                  padding: "15px 0",
                  borderRadius: RADIUS.md,
                  border: `1px solid ${COLORS.lineLit}`,
                  background: GRADIENTS.card,
                  color: COLORS.cream,
                  fontWeight: 700,
                  fontSize: 14,
                  boxShadow: SHADOWS.raised,
                  cursor: "pointer",
                }}
              >
                Double
              </button>
            )}
          </div>
        ) : phase === "settled" ? (
          <button
            onClick={newRound}
            style={{
              width: "100%",
              background: GRADIENTS.amberButton,
              color: "#1A1305",
              border: "none",
              borderRadius: RADIUS.md,
              padding: "16px 0",
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 0.2,
              boxShadow: SHADOWS.amberGlow,
              cursor: "pointer",
            }}
          >
            Новый раунд
          </button>
        ) : null}
      </div>

      {showFairness && (
        <FairnessModal
          serverSeedHash={serverSeedHash}
          clientSeed={clientSeed}
          onChangeClientSeed={setClientSeed}
          nonce={nonce}
          onClose={() => setShowFairness(false)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Crash — множитель растёт в реальном времени, забрать нужно до краха.
// Crash_point определяется provably fair ОДНИМ числом до начала анимации
// (как и в реальных Crash-играх) — рост на экране это просто анимация
// добегания до уже решённой точки, не "случайность в моменте".
// ---------------------------------------------------------------------------

const CRASH_HOUSE_EDGE_PCT = 1.0;
const CRASH_GROWTH_RATE = 0.00012;
const CRASH_MAX_MULTIPLIER = 1000;

async function calcCrashPoint(serverSeed, clientSeed, nonce) {
  const digestBytes = await hmacSha256Hex(serverSeed, `${clientSeed}:${nonce}`);
  // Берём первые 8 байт для большей точности на хвостах распределения
  let big = 0n;
  for (let i = 0; i < 8; i++) {
    big = (big << 8n) | BigInt(digestBytes[i]);
  }
  const r = Number(big % 100000000n) / 100000000 * 100; // [0,100)
  const rSafe = r >= 100 - 1e-9 ? 100 - 1e-9 : r;
  const raw = (100 - CRASH_HOUSE_EDGE_PCT) / (100 - rSafe);
  const crashPoint = Math.max(1.0, Math.min(raw, CRASH_MAX_MULTIPLIER));
  return Math.round(crashPoint * 100) / 100;
}

function multiplierAtTime(elapsedSeconds) {
  return Math.round(Math.exp(CRASH_GROWTH_RATE * 1000 * elapsedSeconds) * 100) / 100;
}

function timeToReachMultiplier(targetMultiplier) {
  if (targetMultiplier <= 1.0) return 0;
  return Math.log(targetMultiplier) / (CRASH_GROWTH_RATE * 1000);
}

function CrashCanvas({ phase, displayMultiplier, crashPoint }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const padding = 16;
    // Шкалируем по текущему множителю — растёт по мере роста множителя, чтобы линия не улетала за край
    const maxVisibleMult = Math.max(2, displayMultiplier * 1.25);
    const points = [];
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const t = frac * timeToReachMultiplier(displayMultiplier);
      const m = i === steps ? displayMultiplier : multiplierAtTime(t);
      const x = padding + frac * (w - padding * 2);
      const y = h - padding - (Math.min(m, maxVisibleMult) - 1) / (maxVisibleMult - 1) * (h - padding * 2);
      points.push([x, y]);
    }

    // Заливка под кривой
    const fillColor =
      phase === "crashed" ? "rgba(216,92,80,0.18)" : "rgba(232,180,84,0.16)";
    ctx.beginPath();
    ctx.moveTo(padding, h - padding);
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(points[points.length - 1][0], h - padding);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();

    // Сама линия
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = phase === "crashed" ? COLORS.red : COLORS.amber;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.shadowColor = phase === "crashed" ? COLORS.red : COLORS.amber;
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Точка на конце линии
    const last = points[points.length - 1];
    ctx.beginPath();
    ctx.arc(last[0], last[1], 4, 0, Math.PI * 2);
    ctx.fillStyle = phase === "crashed" ? COLORS.red : COLORS.amberLight;
    ctx.fill();
  }, [displayMultiplier, phase]);

  return <canvas ref={canvasRef} style={{ width: "100%", height: 180, display: "block" }} />;
}

function CrashGame({ game, wallet, onBack }) {
  const [betAmount, setBetAmount] = useState(1);
  const [autoCashout, setAutoCashout] = useState("");
  const [phase, setPhase] = useState("betting"); // betting | running | crashed
  const [displayMultiplier, setDisplayMultiplier] = useState(1.0);
  const [cashedOutAt, setCashedOutAt] = useState(null);
  const [crashPoint, setCrashPoint] = useState(null);
  const [history, setHistory] = useState([]);
  const [nonce, setNonce] = useState(0);
  const [showFairness, setShowFairness] = useState(false);
  const [hasActiveBet, setHasActiveBet] = useState(false);

  const startTimeRef = useRef(null);
  const animationRef = useRef(null);
  const crashPointRef = useRef(null);
  const cashedOutRef = useRef(false);

  const [serverSeed] = useState("demo_crash_server_seed_5e7b2a9c4f1d");
  const [serverSeedHash, setServerSeedHash] = useState("");
  const [clientSeed, setClientSeed] = useState(() => Math.random().toString(36).slice(2, 12));

  useEffect(() => {
    sha256Hex(serverSeed).then(setServerSeedHash);
  }, [serverSeed]);

  const canBet =
    (wallet.mode === "demo" || wallet.status === "connected") &&
    betAmount > 0 &&
    betAmount <= wallet.balance &&
    phase === "betting";

  const tick = useCallback(() => {
    if (!startTimeRef.current || crashPointRef.current === null) return;
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const current = multiplierAtTime(elapsed);

    if (current >= crashPointRef.current) {
      setDisplayMultiplier(crashPointRef.current);
      setPhase("crashed");
      setHistory((prev) => [crashPointRef.current, ...prev.slice(0, 11)]);
      return; // останавливаем цикл анимации
    }

    setDisplayMultiplier(current);

    // Авто-кэшаут: если задан и текущий множитель его достиг, а игрок ещё не забрал
    const autoVal = parseFloat(autoCashout);
    if (hasActiveBet && !cashedOutRef.current && autoVal && current >= autoVal) {
      cashedOutRef.current = true;
      setCashedOutAt(autoVal);
      wallet.setBalance((b) => b + betAmount * autoVal);
      setHasActiveBet(false);
    }

    animationRef.current = requestAnimationFrame(tick);
  }, [autoCashout, hasActiveBet, betAmount, wallet]);

  const startRound = useCallback(async () => {
    if (!canBet) return;
    const cp = await calcCrashPoint(serverSeed, clientSeed, nonce);
    crashPointRef.current = cp;
    cashedOutRef.current = false;

    wallet.setBalance((b) => b - betAmount);
    setHasActiveBet(true);
    setCashedOutAt(null);
    setCrashPoint(null);
    setDisplayMultiplier(1.0);
    setPhase("running");
    startTimeRef.current = performance.now();
    animationRef.current = requestAnimationFrame(tick);
  }, [canBet, serverSeed, clientSeed, nonce, betAmount, wallet, tick]);

  const manualCashOut = useCallback(() => {
    if (phase !== "running" || cashedOutRef.current || !hasActiveBet) return;
    cashedOutRef.current = true;
    setCashedOutAt(displayMultiplier);
    wallet.setBalance((b) => b + betAmount * displayMultiplier);
    setHasActiveBet(false);
  }, [phase, hasActiveBet, displayMultiplier, betAmount, wallet]);

  useEffect(() => {
    if (phase === "crashed") {
      setCrashPoint(crashPointRef.current);
      setNonce((n) => n + 1);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    }
  }, [phase]);

  useEffect(() => () => animationRef.current && cancelAnimationFrame(animationRef.current), []);

  const newRound = useCallback(() => {
    setPhase("betting");
    setDisplayMultiplier(1.0);
    setCashedOutAt(null);
    setCrashPoint(null);
    setHasActiveBet(false);
  }, []);

  const missedRound = phase === "crashed" && cashedOutAt === null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: GRADIENTS.feltBg,
        zIndex: 40,
        display: "flex",
        flexDirection: "column",
        fontFamily: "Inter, sans-serif",
        color: COLORS.cream,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 18px",
          borderBottom: `1px solid ${COLORS.line}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={onBack}
            style={{
              background: GRADIENTS.card,
              border: `1px solid ${COLORS.line}`,
              borderRadius: RADIUS.sm + 2,
              width: 34,
              height: 34,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: COLORS.cream,
              cursor: "pointer",
              boxShadow: SHADOWS.raised,
            }}
          >
            <ChevronRight size={16} style={{ transform: "rotate(180deg)" }} />
          </button>
          <TrendingUp size={18} color={game.accent} />
          <span style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>
            Crash
          </span>
        </div>
        <button
          onClick={() => setShowFairness(true)}
          style={{
            background: "none",
            border: "none",
            color: COLORS.creamDim,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: 11.5,
          }}
        >
          <ShieldCheck size={14} color={COLORS.amber} />
          Fairness
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "18px 18px 8px" }}>
        {/* История последних крахов */}
        {history.length > 0 && (
          <div style={{ display: "flex", gap: 6, marginBottom: 14, overflowX: "auto" }}>
            {history.map((h, i) => (
              <div
                key={i}
                style={{
                  flexShrink: 0,
                  padding: "5px 9px",
                  borderRadius: RADIUS.sm,
                  background: h >= 2 ? "rgba(232,180,84,0.15)" : "rgba(216,92,80,0.15)",
                  color: h >= 2 ? COLORS.amber : COLORS.red,
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 11.5,
                  fontWeight: 700,
                }}
              >
                x{h.toFixed(2)}
              </div>
            ))}
          </div>
        )}

        {/* Графики и текущий множитель */}
        <div
          style={{
            background: GRADIENTS.card,
            border: `1px solid ${COLORS.line}`,
            borderRadius: RADIUS.lg,
            padding: SPACE.md,
            marginBottom: SPACE.lg,
            boxShadow: SHADOWS.card,
            position: "relative",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: 4 }}>
            <div
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 38,
                fontWeight: 700,
                color: phase === "crashed" ? COLORS.red : COLORS.amber,
                textShadow:
                  phase === "crashed"
                    ? `0 0 16px rgba(216,92,80,0.4)`
                    : `0 0 16px rgba(232,180,84,0.35)`,
              }}
            >
              x{displayMultiplier.toFixed(2)}
            </div>
            {phase === "crashed" && (
              <div style={{ color: COLORS.red, fontWeight: 700, fontSize: 13, marginTop: 2 }}>
                Крах
              </div>
            )}
            {cashedOutAt && (
              <div style={{ color: COLORS.amber, fontWeight: 700, fontSize: 13, marginTop: 2 }}>
                Забрано x{cashedOutAt.toFixed(2)} · {(betAmount * cashedOutAt).toFixed(4)} TON
              </div>
            )}
          </div>
          <CrashCanvas phase={phase} displayMultiplier={displayMultiplier} crashPoint={crashPoint} />
        </div>

        {missedRound && (
          <div
            style={{
              textAlign: "center",
              color: COLORS.red,
              fontWeight: 600,
              fontSize: 13.5,
              marginBottom: 14,
            }}
          >
            Не успели забрать — ставка {betAmount.toFixed(2)} TON потеряна
          </div>
        )}

        {/* Ставка и авто-кэшаут — только до старта */}
        {phase === "betting" && (
          <>
            <div style={{ marginBottom: SPACE.md }}>
              <div
                style={{
                  fontSize: 11,
                  color: COLORS.creamDim,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  marginBottom: 6,
                }}
              >
                Ставка, TON
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="number"
                  value={betAmount}
                  min={game.minBet}
                  step={0.1}
                  onChange={(e) => setBetAmount(parseFloat(e.target.value) || 0)}
                  style={{
                    flex: 1,
                    background: COLORS.feltDeep,
                    border: `1px solid ${COLORS.line}`,
                    borderRadius: RADIUS.sm + 2,
                    padding: "13px 14px",
                    color: COLORS.cream,
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 15,
                    fontWeight: 600,
                    outline: "none",
                    boxShadow: SHADOWS.inset,
                  }}
                />
                {[0.5, 2, 5].map((mult) => (
                  <button
                    key={mult}
                    onClick={() => setBetAmount((b) => Math.round(b * mult * 100) / 100)}
                    style={{
                      background: GRADIENTS.card,
                      border: `1px solid ${COLORS.lineLit}`,
                      borderRadius: RADIUS.sm + 2,
                      padding: "0 13px",
                      color: COLORS.creamDim,
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: SHADOWS.raised,
                    }}
                  >
                    {mult === 0.5 ? "½" : `x${mult}`}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: SPACE.lg }}>
              <div
                style={{
                  fontSize: 11,
                  color: COLORS.creamDim,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  marginBottom: 6,
                }}
              >
                Авто-забрать на (необязательно)
              </div>
              <input
                type="number"
                value={autoCashout}
                placeholder="например 2.00"
                min={1.01}
                step={0.1}
                onChange={(e) => setAutoCashout(e.target.value)}
                style={{
                  width: "100%",
                  background: COLORS.feltDeep,
                  border: `1px solid ${COLORS.line}`,
                  borderRadius: RADIUS.sm + 2,
                  padding: "13px 14px",
                  color: COLORS.cream,
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 14,
                  outline: "none",
                  boxShadow: SHADOWS.inset,
                }}
              />
            </div>
          </>
        )}
      </div>

      {/* Кнопка действия */}
      <div style={{ padding: "12px 18px calc(16px + env(safe-area-inset-bottom))" }}>
        {wallet.mode === "real" && wallet.status !== "connected" ? (
          <div style={{ textAlign: "center", color: COLORS.creamDim, fontSize: 13, padding: "14px 0" }}>
            Подключите кошелёк, чтобы делать ставки
          </div>
        ) : phase === "betting" ? (
          <button
            onClick={startRound}
            disabled={!canBet}
            style={{
              width: "100%",
              background: canBet ? GRADIENTS.amberButton : COLORS.felt3,
              color: canBet ? "#1A1305" : COLORS.creamDim,
              border: canBet ? "none" : `1px solid ${COLORS.line}`,
              borderRadius: RADIUS.md,
              padding: "16px 0",
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 0.2,
              boxShadow: canBet ? SHADOWS.amberGlow : "none",
              cursor: canBet ? "pointer" : "default",
            }}
          >
            {betAmount > wallet.balance ? "Недостаточно средств" : "Сделать ставку"}
          </button>
        ) : phase === "running" ? (
          <button
            onClick={manualCashOut}
            disabled={!hasActiveBet}
            style={{
              width: "100%",
              background: hasActiveBet ? GRADIENTS.amberButton : COLORS.felt3,
              color: hasActiveBet ? "#1A1305" : COLORS.creamDim,
              border: "none",
              borderRadius: RADIUS.md,
              padding: "16px 0",
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 0.2,
              boxShadow: hasActiveBet ? SHADOWS.amberGlow : "none",
              cursor: hasActiveBet ? "pointer" : "default",
            }}
          >
            {hasActiveBet
              ? `Забрать ${(betAmount * displayMultiplier).toFixed(4)} TON`
              : "Забрано"}
          </button>
        ) : (
          <button
            onClick={newRound}
            style={{
              width: "100%",
              background: GRADIENTS.amberButton,
              color: "#1A1305",
              border: "none",
              borderRadius: RADIUS.md,
              padding: "16px 0",
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 0.2,
              boxShadow: SHADOWS.amberGlow,
              cursor: "pointer",
            }}
          >
            Новый раунд
          </button>
        )}
      </div>

      {showFairness && (
        <FairnessModal
          serverSeedHash={serverSeedHash}
          clientSeed={clientSeed}
          onChangeClientSeed={setClientSeed}
          nonce={nonce}
          onClose={() => setShowFairness(false)}
        />
      )}
    </div>
  );
}

function GamePlaceholder({ game, onBack }) {
  const Icon = game.icon;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: GRADIENTS.feltBg,
        zIndex: 40,
        display: "flex",
        flexDirection: "column",
        fontFamily: "Inter, sans-serif",
        color: COLORS.cream,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "16px 18px",
          borderBottom: `1px solid ${COLORS.line}`,
        }}
      >
        <button
          onClick={onBack}
          style={{
            background: COLORS.felt2,
            border: `1px solid ${COLORS.line}`,
            borderRadius: 10,
            width: 34,
            height: 34,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: COLORS.cream,
            cursor: "pointer",
          }}
        >
          <ChevronRight size={16} style={{ transform: "rotate(180deg)" }} />
        </button>
        <Icon size={18} color={game.accent} />
        <span style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 600 }}>
          {game.name}
        </span>
      </div>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            background: COLORS.felt2,
            border: `1px solid ${COLORS.line}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 18,
          }}
        >
          <Icon size={26} color={game.accent} />
        </div>
        <div style={{ fontFamily: "'Fraunces', serif", fontSize: 20, marginBottom: 8 }}>
          {game.name} в разработке
        </div>
        <p style={{ color: COLORS.creamDim, fontSize: 13.5, maxWidth: 260, lineHeight: 1.5 }}>
          Сейчас собран только каркас приложения. Игровая логика и provably fair RNG для {game.name} — следующий шаг.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bottom nav
// ---------------------------------------------------------------------------

function BottomNav({ active, onChange }) {
  const items = [
    { id: "lobby", label: "Игры", icon: Dices },
    { id: "history", label: "История", icon: History },
    { id: "fair", label: "Fairness", icon: ShieldCheck },
    { id: "settings", label: "Настройки", icon: Settings },
  ];
  return (
    <div
      style={{
        display: "flex",
        borderTop: `1px solid ${COLORS.line}`,
        background: GRADIENTS.sheetTop,
        boxShadow: "0 -8px 24px -8px rgba(0,0,0,0.4)",
        padding: "10px 6px calc(8px + env(safe-area-inset-bottom))",
      }}
    >
      {items.map((it) => {
        const Icon = it.icon;
        const isActive = active === it.id;
        return (
          <button
            key={it.id}
            onClick={() => onChange(it.id)}
            style={{
              flex: 1,
              background: "none",
              border: "none",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 5,
              padding: "6px 0",
              cursor: "pointer",
              color: isActive ? COLORS.amber : COLORS.creamDim,
              position: "relative",
              transition: "color 0.15s",
            }}
          >
            {isActive && (
              <div
                style={{
                  position: "absolute",
                  top: -10,
                  width: 28,
                  height: 2.5,
                  borderRadius: RADIUS.pill,
                  background: COLORS.amber,
                  boxShadow: `0 0 6px ${COLORS.amber}`,
                }}
              />
            )}
            <Icon size={18} strokeWidth={isActive ? 2.4 : 1.8} />
            <span style={{ fontSize: 10.5, fontWeight: isActive ? 700 : 400, letterSpacing: 0.1 }}>
              {it.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Root
// ---------------------------------------------------------------------------

export default function CasinoApp() {
  const wallet = useWallet();
  const [walletOpen, setWalletOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("lobby");
  const [activeGame, setActiveGame] = useState(null);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: GRADIENTS.feltBg,
        display: "flex",
        flexDirection: "column",
        fontFamily: "Inter, sans-serif",
        color: COLORS.cream,
        maxWidth: 480,
        margin: "0 auto",
        position: "relative",
      }}
    >
      {FONT_LINKS}

      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "18px 16px 14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: RADIUS.sm,
              background: GRADIENTS.amberButton,
              boxShadow: SHADOWS.amberGlowSoft,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Spade size={17} color="#1A1305" strokeWidth={2.4} />
          </div>
          <div>
            <div
              style={{
                fontFamily: "'Fraunces', serif",
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: -0.3,
                color: COLORS.cream,
                lineHeight: 1.15,
              }}
            >
              Зелёный стол
            </div>
            <div style={{ fontSize: 10.5, color: COLORS.creamDim, marginTop: 1, letterSpacing: 0.2 }}>
              18+ · играйте ответственно
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Компактный переключатель режима, как в 1win/Stake */}
          <div
            style={{
              display: "flex",
              background: COLORS.feltDeep,
              border: `1px solid ${COLORS.line}`,
              borderRadius: RADIUS.sm + 2,
              padding: 2,
              boxShadow: SHADOWS.inset,
            }}
          >
            {[
              { key: "real", label: "Real" },
              { key: "demo", label: "Demo" },
            ].map((m) => {
              const disabled = TEST_MODE && m.key === "real";
              return (
                <button
                  key={m.key}
                  onClick={() => !disabled && wallet.setMode(m.key)}
                  disabled={disabled}
                  title={disabled ? "Скоро" : undefined}
                  style={{
                    padding: "6px 10px",
                    borderRadius: RADIUS.sm,
                    border: "none",
                    background: wallet.mode === m.key ? GRADIENTS.amberButton : "transparent",
                    color: disabled ? COLORS.amberDim : wallet.mode === m.key ? "#1A1305" : COLORS.creamDim,
                    fontWeight: 700,
                    fontSize: 11,
                    boxShadow: wallet.mode === m.key ? SHADOWS.amberGlowSoft : "none",
                    cursor: disabled ? "not-allowed" : "pointer",
                    opacity: disabled ? 0.55 : 1,
                    transition: "background 0.15s, box-shadow 0.15s",
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setWalletOpen(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: GRADIENTS.card,
              border: `1px solid ${COLORS.lineLit}`,
              borderRadius: RADIUS.md,
              padding: "9px 13px",
              cursor: "pointer",
              color: COLORS.cream,
              boxShadow: SHADOWS.raised,
            }}
          >
            <Wallet size={15} color={COLORS.amber} />
            {wallet.mode === "demo" ? (
              <span
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                {wallet.balance.toFixed(2)}
              </span>
            ) : wallet.status === "connected" ? (
              <span
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                {wallet.balance.toFixed(2)} TON
              </span>
            ) : (
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Подключить</span>
            )}
          </button>
        </div>
      </div>

      {/* Signature live ticker */}
      <LiveTicker />

      {/* Body */}
      <div style={{ flex: 1, padding: "18px 16px 8px", overflowY: "auto" }}>
        {activeTab === "lobby" && (
          <>
            <div
              style={{
                fontSize: 12,
                color: COLORS.creamDim,
                textTransform: "uppercase",
                letterSpacing: 0.6,
                marginBottom: 12,
              }}
            >
              Игры
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}
            >
              {GAMES.map((g) => (
                <GameCard key={g.id} game={g} onOpen={setActiveGame} />
              ))}
            </div>
          </>
        )}

        {activeTab === "history" && <EmptyState text="История ставок появится здесь после первой игры" />}
        {activeTab === "fair" && <FairnessTab />}
        {activeTab === "settings" && <EmptyState text="Настройки профиля и лимитов" />}
      </div>

      <BottomNav active={activeTab} onChange={setActiveTab} />

      {walletOpen && (
        <WalletPanel wallet={wallet} onClose={() => setWalletOpen(false)} />
      )}
      {activeGame && activeGame.id === "dice" && (
        <DiceGame game={activeGame} wallet={wallet} onBack={() => setActiveGame(null)} />
      )}
      {activeGame && activeGame.id === "mines" && (
        <MinesGame game={activeGame} wallet={wallet} onBack={() => setActiveGame(null)} />
      )}
      {activeGame && activeGame.id === "blackjack" && (
        <BlackjackGame game={activeGame} wallet={wallet} onBack={() => setActiveGame(null)} />
      )}
      {activeGame && activeGame.id === "crash" && (
        <CrashGame game={activeGame} wallet={wallet} onBack={() => setActiveGame(null)} />
      )}
      {activeGame && !["dice", "mines", "blackjack", "crash"].includes(activeGame.id) && (
        <GamePlaceholder game={activeGame} onBack={() => setActiveGame(null)} />
      )}
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "60px 24px",
        textAlign: "center",
        color: COLORS.creamDim,
        fontSize: 13.5,
        lineHeight: 1.6,
      }}
    >
      {text}
    </div>
  );
}

function FairnessTab() {
  return (
    <div>
      <div
        style={{
          fontSize: 12,
          color: COLORS.creamDim,
          textTransform: "uppercase",
          letterSpacing: 0.6,
          marginBottom: 12,
        }}
      >
        Provably Fair
      </div>
      <div
        style={{
          background: COLORS.felt2,
          border: `1px solid ${COLORS.line}`,
          borderRadius: 14,
          padding: 16,
          fontSize: 13,
          color: COLORS.creamDim,
          lineHeight: 1.6,
        }}
      >
        <ShieldCheck size={18} color={COLORS.amber} style={{ marginBottom: 8 }} />
        <p style={{ color: COLORS.cream, marginBottom: 8, fontWeight: 600 }}>
          Раздел в разработке
        </p>
        Здесь появится проверка честности раундов: server seed, client seed и
        nonce для каждой игры, плюс инструмент для самостоятельной проверки
        результата.
      </div>
    </div>
  );
}
