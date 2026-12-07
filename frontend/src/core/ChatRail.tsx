import React from 'react';
import { ChatWindow } from '../shared/ChatWindow';

interface ChatRailProps {
  open: boolean;
  onClose: () => void;
}

/**
 * The conversation is a persistent workspace object on wide screens. Below
 * 1280px it becomes a detail layer opened from the top bar, never a second
 * scrolling column squeezed beside the reading surface.
 */
export const ChatRail: React.FC<ChatRailProps> = ({ open, onClose }) => (
  <aside id="ink-chat" className="ink-chat" data-open={open} aria-label="本地对话">
    <button type="button" className="ink-chat__close d-mini" onClick={onClose}>
      关闭对话
    </button>
    <ChatWindow />
  </aside>
);
