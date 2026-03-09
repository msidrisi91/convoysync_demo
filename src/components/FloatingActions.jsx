import React, { useState } from 'react';
import { Search, Volume2, Mic, MessagesSquare, Coffee, Fuel, Utensils, X } from 'lucide-react';
import './FloatingActions.css';

const FloatingActions = ({ onSearch, onPTTStart, onPTTEnd, onToggleChat }) => {
  const [showSearch, setShowSearch] = useState(false);

  return (
    <div className="floating-actions-container">
      
      <div className="fab-wrapper">
        <button className="fab-btn" onClick={() => setShowSearch(!showSearch)}>
          {showSearch ? <X size={24} color="#5f6368" /> : <Search size={24} color="#5f6368" />}
        </button>
        
        {showSearch && (
          <div className="fab-slide-out">
            <button className="fab-btn mini-fab" onClick={() => { onSearch('gas station'); setShowSearch(false); }}>
              <Fuel size={20} color="#5f6368" />
            </button>
            <button className="fab-btn mini-fab" onClick={() => { onSearch('restaurant'); setShowSearch(false); }}>
              <Utensils size={20} color="#5f6368" />
            </button>
            <button className="fab-btn mini-fab" onClick={() => { onSearch('cafe'); setShowSearch(false); }}>
              <Coffee size={20} color="#5f6368" />
            </button>
          </div>
        )}
      </div>

      <button className="fab-btn">
        <Volume2 size={24} color="#5f6368" />
      </button>
      <button 
        className="fab-btn ptt-btn" 
        onMouseDown={onPTTStart} 
        onMouseUp={onPTTEnd}
        onTouchStart={onPTTStart}
        onTouchEnd={onPTTEnd}
      >
        <Mic size={24} color="#1a73e8" />
      </button>
      <button className="fab-btn" onClick={onToggleChat}>
        <MessagesSquare size={24} color="#5f6368" />
      </button>
    </div>
  );
};

export default FloatingActions;
