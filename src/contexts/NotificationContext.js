import React, { createContext, useContext, useState } from 'react';

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const [messages, setMessages] = useState([]);

  const addNotification = (type, text) => {
    const id = Date.now().toString();
    setMessages((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }, 4000);
  };

  const value = {
    messages,
    addSuccess: (text) => addNotification('success', text),
    addError: (text) => addNotification('error', text),
    addInfo: (text) => addNotification('info', text),
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  return useContext(NotificationContext);
}


