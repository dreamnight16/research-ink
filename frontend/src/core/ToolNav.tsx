import React from 'react';
import type { ToolDefinition } from './pluginRegistry';
import { dndlPress } from '../shared/dndl';

interface ToolNavProps {
  tools: ToolDefinition[];
  active: string;
  onSelect: (name: string) => void;
  variant?: 'rail' | 'bar';
}

/**
 * 工具就是工作台的对象。竖栏只放序号（方向感），顶栏放序号与名称（可读性）；
 * 当前项同时由 aria-current、序号颜色与“当前”文本表达，不只靠颜色。
 */
export const ToolNav: React.FC<ToolNavProps> = ({ tools, active, onSelect, variant = 'rail' }) => {
  const prefix = '02';

  if (variant === 'rail') {
    return (
      <nav className="d3-rail__index ink-rail__nav" aria-label="研究工具">
        {tools.map((tool, index) => {
          const isActive = tool.name === active;
          return (
            <button
              key={tool.name}
              type="button"
              data-tool={tool.name}
              className="ink-rail-btn"
              aria-current={isActive ? 'page' : undefined}
              title={`${prefix} ${tool.displayName}`}
              aria-label={`${prefix} ${tool.displayName}`}
              onClick={(event) => {
                onSelect(tool.name);
                dndlPress(event.currentTarget);
              }}
            >
              <span className="ink-rail-btn__n d3-mono">{String(index + 1).padStart(2, '0')}</span>
              <span className="ink-rail-btn__here">当前</span>
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="d3-topbar__nav ink-bar__nav" aria-label="研究工具">
      {tools.map((tool, index) => {
        const isActive = tool.name === active;
        return (
          <button
            key={tool.name}
            type="button"
            data-tool={tool.name}
            className="d3-topbar__link ink-bar__link"
            aria-current={isActive ? 'page' : undefined}
            onClick={(event) => {
              onSelect(tool.name);
              dndlPress(event.currentTarget);
            }}
          >
            <span className="d3-mono">{String(index + 1).padStart(2, '0')}</span>
            {tool.displayName}
          </button>
        );
      })}
    </nav>
  );
};
