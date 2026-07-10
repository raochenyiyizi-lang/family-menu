import type { DishTag } from "../types";
import { DISH_TAG_LABELS, DISH_TAG_ICONS } from "../types";
import { useRef, useCallback, useEffect } from "react";
import "./TagFilter.css";

interface Props {
  value: DishTag;
  onChange: (v: DishTag) => void;
}

const TAGS: DishTag[] = ["all", "meat", "vegetable", "soup", "seafood", "soy", "staple", "egg"];

export default function TagFilter({ value, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging.current || !containerRef.current) return;
    e.preventDefault();
    const x = e.pageX - (containerRef.current.offsetLeft || 0);
    const walk = (x - startX.current) * 1.5;
    containerRef.current.scrollLeft = scrollLeft.current - walk;
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
  }, [handleMouseMove]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target instanceof HTMLButtonElement) return;
    isDragging.current = true;
    startX.current = e.pageX - (containerRef.current?.offsetLeft || 0);
    scrollLeft.current = containerRef.current?.scrollLeft || 0;
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  }, [handleMouseMove, handleMouseUp]);

  useEffect(() => {
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  return (
    <div
      ref={containerRef}
      className="tag-filter"
      onMouseDown={handleMouseDown}
    >
      <div className="tag-filter-inner">
        {TAGS.map((tag) => (
          <button
            key={tag}
            className={`tag-btn ${value === tag ? "tag-btn--active" : ""}`}
            onClick={() => onChange(tag)}
          >
            {tag !== "all" && (
              <span className="tag-btn-icon">{DISH_TAG_ICONS[tag]}</span>
            )}
            {DISH_TAG_LABELS[tag]}
          </button>
        ))}
      </div>
    </div>
  );
}
