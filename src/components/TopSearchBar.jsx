import React from 'react';
import { Menu, Mic, Search } from 'lucide-react';
import './TopSearchBar.css';

const TopSearchBar = ({ onSearch }) => {
  return (
    <div className="top-search-bar floating-panel">
      <div className="search-icon-btn">
        <Menu size={24} color="#5f6368" />
      </div>
      <input 
        type="text" 
        className="search-input" 
        placeholder="Search here"
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSearch(e.target.value);
        }}
      />
      <div className="search-icon-btn">
        <Mic size={24} color="#5f6368" />
      </div>
    </div>
  );
};

export default TopSearchBar;
