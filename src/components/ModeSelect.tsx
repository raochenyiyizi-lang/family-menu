import type { AppMode } from "../types";
import "./ModeSelect.css";

interface Props {
  onSelect: (mode: AppMode) => void;
}

export default function ModeSelect({ onSelect }: Props) {
  return (
    <div className="mode-select">
      <div className="mode-select-header">
        <h1>🍳 明天吃什么</h1>
        <p className="mode-select-subtitle">家庭点菜系统</p>
      </div>
      <div className="mode-select-buttons">
        <button
          className="mode-btn mode-btn-order"
          onClick={() => onSelect("ordering")}
        >
          <span className="mode-btn-icon">✋</span>
          <span className="mode-btn-label">我要点菜</span>
          <span className="mode-btn-desc">选好明天想吃的菜</span>
        </button>
        <button
          className="mode-btn mode-btn-cook"
          onClick={() => onSelect("cook")}
        >
          <span className="mode-btn-icon">👨‍🍳</span>
          <span className="mode-btn-label">我是厨师</span>
          <span className="mode-btn-desc">看看明天要做什么菜</span>
        </button>
        <button
          className="mode-btn mode-btn-manage"
          onClick={() => onSelect("manage")}
        >
          <span className="mode-btn-icon">📒</span>
          <span className="mode-btn-label">管理菜单</span>
          <span className="mode-btn-desc">添加或删除菜品</span>
        </button>
      </div>
    </div>
  );
}
