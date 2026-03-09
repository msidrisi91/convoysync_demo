import React, { useState, useEffect, useRef } from 'react';
import { Send, X, Minus } from 'lucide-react';
import './ChatPopup.css';

const ChatPopup = ({ messages, currentUserId, users, mode, onClose, onSendMessage, onModeChange }) => {
  const [text, setText] = useState('');
  const messagesEndRef = useRef(null);
  
  // Drag logic
  const [dragY, setDragY] = useState(0);
  const isDragging = useRef(false);
  const startY = useRef(0);

  // Auto-scroll to bottom when new messages arrive (only in full mode)
  useEffect(() => {
    if (mode === 'full') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, mode]);

  const handleSend = (e) => {
    e.preventDefault();
    if (text.trim()) {
      onSendMessage({ type: 'text', text: text.trim() });
      setText('');
      // Auto close if in mini mode
      if (mode === 'mini') {
        onClose();
      }
    }
  };

  const getUserInitials = (id) => {
    if (id === currentUserId) return 'ME';
    const user = users.find(u => u.id === id);
    if (!user) return id.substring(0, 2).toUpperCase();
    return user.id.substring(0, 2).toUpperCase();
  };

  // --- Drag Handling ---
  const handlePointerDown = (e) => {
    isDragging.current = true;
    startY.current = e.clientY || (e.touches && e.touches[0].clientY);
    document.addEventListener('mousemove', handlePointerMove);
    document.addEventListener('mouseup', handlePointerUp);
    document.addEventListener('touchmove', handlePointerMove, { passive: false });
    document.addEventListener('touchend', handlePointerUp);
  };

  const handlePointerMove = (e) => {
    if (!isDragging.current) return;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    const deltaY = clientY - startY.current;
    
    // Always track drag distance to animate
    if (mode === 'full') {
      if (deltaY > 0) setDragY(deltaY); // Only drag down from full
    } else if (mode === 'mini') {
      // Allow dragging up (negative delta) AND down (positive delta)
      setDragY(deltaY); 
    }
  };

  const handlePointerUp = (e) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    document.removeEventListener('mousemove', handlePointerMove);
    document.removeEventListener('mouseup', handlePointerUp);
    document.removeEventListener('touchmove', handlePointerMove);
    document.removeEventListener('touchend', handlePointerUp);

    // Snapshot final drag distance
    const finalDrag = dragY;

    // Reset transform *immediately* so we don't jump when mode flips
    setDragY(0);

    // If it was just a tap (movement < 10px), toggle the mode
    if (Math.abs(finalDrag) < 10) {
      if (mode === 'mini') onModeChange('full');
      else onModeChange('mini');
      return;
    }

    // Evaluate thresholds
    if (mode === 'full') {
      if (finalDrag > 150) {
        onClose(); // Big swipe down = close completely
        onModeChange('mini'); // reset mode for next open
      } else if (finalDrag > 50) {
        onModeChange('mini'); // Medium swipe down = shrink to mini
      }
    } else if (mode === 'mini') {
      if (finalDrag < -50) {
        onModeChange('full'); // Swipe UP = expand to full
      } else if (finalDrag > 50) {
        onClose(); // Swipe DOWN = dismiss
      }
    }
  };

  // Determine styles based on mode and drag
  const isMini = mode === 'mini';
  const drawerHeight = isMini ? '120px' : '75vh';
  const transformStyle = `translateY(${dragY}px)`;

  return (
    <div 
      className={`chat-popup-drawer ${isDragging.current ? 'dragging' : ''} ${isMini ? 'chat-mini' : 'chat-full'}`}
      style={{ height: drawerHeight, transform: transformStyle }}
    >
      <div 
        className="chat-drag-handle" 
        onMouseDown={handlePointerDown}
        onTouchStart={handlePointerDown}
        onClick={() => onModeChange(isMini ? 'full' : 'mini')} // fallback tap
      >
        <Minus size={32} color="#ccc" className="drag-icon" />
      </div>

      {!isMini && (
        <div className="chat-header">
          <h3 className="chat-title">Convoy Chat</h3>
          <button className="chat-close-btn" onClick={onClose} type="button">
            <X size={20} color="#5f6368" />
          </button>
        </div>
      )}

      {/* Messages only visible in full mode */}
      <div className={`chat-messages-area ${isMini ? 'hidden' : ''}`}>
        {messages.length === 0 ? (
          <div className="chat-empty-state">No messages yet. Send a text or use Walkie-Talkie!</div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.userId === currentUserId;
            return (
              <div key={msg.id} className={`chat-message-row ${isMe ? 'message-mine' : 'message-yours'}`}>
                {!isMe && <div className="chat-avatar">{getUserInitials(msg.userId)}</div>}
                <div className={`chat-bubble ${isMe ? 'bubble-mine' : 'bubble-yours'}`}>
                  {msg.type === 'text' ? (
                    <div className="chat-text">{msg.text}</div>
                  ) : (
                    <div className="chat-voice-note">
                      <audio controls src={`data:audio/webm;base64,${msg.audioBase64}`} className="voice-audio-element" />
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-area" onSubmit={handleSend}>
        <input 
          type="text" 
          className="chat-input-field" 
          placeholder="Type a message..." 
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus={isMini}
        />
        <button type="submit" className="chat-send-btn" disabled={!text.trim()}>
          <Send size={18} color={text.trim() ? '#1a73e8' : '#aaa'} />
        </button>
      </form>
    </div>
  );
};

export default ChatPopup;
