import { useEffect, useState } from "react";
import "./BentoTabs.css";

type TabKey = "breakfast" | "lunch" | "dinner";

interface TabDef {
  key: TabKey;
  label: string;
  kanji: string;       // 大字：朝 / 昼 / 夜
  enLabel: string;     // 英文小字：MORNING / NOON / NIGHT
  symbol: string;      // 主图标
  accent: string;      // 主题色
  accentDeep: string;
  romanHour: string;   // 时间：7:00 / 12:00 / 19:00
}

const TABS: TabDef[] = [
  {
    key: "breakfast",
    label: "早餐",
    kanji: "朝",
    enLabel: "MORNING",
    symbol: "🍙",
    accent: "var(--morning)",
    accentDeep: "#c68a3e",
    romanHour: "07:00",
  },
  {
    key: "lunch",
    label: "午餐",
    kanji: "昼",
    enLabel: "NOON",
    symbol: "🍱",
    accent: "var(--noon)",
    accentDeep: "#8e3a1f",
    romanHour: "12:00",
  },
  {
    key: "dinner",
    label: "晚餐",
    kanji: "夜",
    enLabel: "NIGHT",
    symbol: "🍶",
    accent: "var(--evening)",
    accentDeep: "#23404f",
    romanHour: "19:00",
  },
];

interface Props {
  value: TabKey;
  onChange: (k: TabKey) => void;
  counts: Record<TabKey, number>;
}

export default function BentoTabs({ value, onChange, counts }: Props) {
  // 微妙高亮指示器的位置（由 active tab 控制）
  const [hoverKey, setHoverKey] = useState<TabKey | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className={`bento-tabs ${mounted ? "bento-tabs--in" : ""}`}>
      <div className="bento-tabs-rule" />
      <div className="bento-tabs-inner">
        {TABS.map((tab, i) => {
          const active = value === tab.key;
          const hover = hoverKey === tab.key;
          const count = counts[tab.key];
          return (
            <button
              key={tab.key}
              className={`bento-tab ${active ? "bento-tab--active" : ""}`}
              onClick={() => onChange(tab.key)}
              onMouseEnter={() => setHoverKey(tab.key)}
              onMouseLeave={() => setHoverKey(null)}
              style={
                {
                  "--tab-accent": tab.accent,
                  "--tab-accent-deep": tab.accentDeep,
                } as React.CSSProperties
              }
            >
              {/* 顶部分隔线（在 active 时变成实心横条 + 木纹） */}
              <span className="bento-tab-rule" />

              {/* 主图标（描边日式印章风） */}
              <span className="bento-tab-hanko" aria-hidden>
                <span className="bento-tab-hanko-glyph">{tab.symbol}</span>
                <span className="bento-tab-hanko-frame" />
              </span>

              {/* 数量角标：便当贴纸 */}
              {count > 0 && (
                <span className="bento-tab-sticker">
                  <span className="bento-tab-sticker-pin" />
                  {count}
                </span>
              )}

              {/* 编号：tab 上方细线 */}
              <span className="bento-tab-no">
                No.0{i + 1}
              </span>

              {/* 大字汉字 */}
              <span className="bento-tab-kanji">{tab.kanji}</span>

              {/* 中文标签 + 英文小字 + 时间 */}
              <span className="bento-tab-label">{tab.label}</span>
              <span className="bento-tab-en">{tab.enLabel}</span>
              <span className="bento-tab-hour">{tab.romanHour}</span>

              {/* 选中时的朱印效果 */}
              {active && (
                <span className="bento-tab-vermilion" aria-hidden>
                  <span className="bento-tab-vermilion-circle" />
                  <span className="bento-tab-vermilion-text">膳</span>
                </span>
              )}

              {/* hover 提示：底部三行虚线 */}
              <span
                className={`bento-tab-dashes ${hover && !active ? "is-on" : ""}`}
                aria-hidden
              >
                <i /><i /><i />
              </span>
            </button>
          );
        })}
      </div>
      <div className="bento-tabs-rule bento-tabs-rule--bottom" />
    </div>
  );
}
