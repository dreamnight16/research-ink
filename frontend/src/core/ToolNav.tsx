import React from 'react';
import type { ToolDefinition } from './pluginRegistry';
import { dndlPress } from '../shared/dndl';

interface ToolNavProps {
  tools: ToolDefinition[];
  active: string;
  onSelect: (name: string) => void;
}

/**
 * Tools are the primary objects of the workbench. The rail shows object identity
 * (number and name) and the current object in text, not only in colour.
 */
export const ToolNav: React.FC<ToolNavProps> = ({ tools, active, onSelect }) => (
  <nav className="ink-nav" aria-label="研究工具">
    <p className="ink-nav__head">工具</p>
    {tools.map((tool, index) => {
      const isActive = tool.name === active;
      return (
        <button
          key={tool.name}
          type="button"
          data-tool={tool.name}
          className="ink-tile"
          aria-current={isActive ? 'page' : undefined}
          title={tool.displayName}
          onClick={(event) => {
            onSelect(tool.name);
            dndlPress(event.currentTarget);
          }}
        >
          <span className="ink-tile__index">{String(index + 1).padStart(2, '0')}</span>
          <span className="ink-tile__label">{tool.displayName}</span>
          <span className="ink-tile__here">当前</span>
          <span className="ink-sr">{tool.kicker}</span>
        </button>
      );
    })}
  </nav>
);
