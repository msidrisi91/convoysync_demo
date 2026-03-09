import React, { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import './NotificationToast.css';

const NotificationToast = ({ message, senderName, onClick, duration = 5000, onClose }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Mount animation
    requestAnimationFrame(() => setVisible(true));

    const slideOutTimer = setTimeout(() => {
      setVisible(false);
    }, duration - 300); // Start sliding out slightly before full duration

    const unmountTimer = setTimeout(() => {
      onClose();
    }, duration);

    return () => {
      clearTimeout(slideOutTimer);
      clearTimeout(unmountTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duration]);

  const handleClick = () => {
    setVisible(false);
    setTimeout(() => {
      onClick();
      onClose();
    }, 300); // allow slide out animation
  };

  return (
    <div 
      className={`notification-toast ${visible ? 'toast-visible' : ''}`}
      onClick={handleClick}
    >
      <div className="toast-icon">
        <MessageCircle size={20} color="white" />
      </div>
      <div className="toast-content">
        <div className="toast-sender">{senderName || 'New Message'}</div>
        <div className="toast-text">{message}</div>
      </div>
    </div>
  );
};

export default NotificationToast;
