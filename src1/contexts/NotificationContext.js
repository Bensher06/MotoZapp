import React, { createContext, useContext, useState } from 'react';

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const [messages, setMessages] = useState([]);

  const addNotification = (type, text, payload) => {
    const id = Date.now().toString();
    setMessages((prev) => [...prev, { id, type, text, payload }]);
    setTimeout(() => {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }, 4000);
  };

  const value = {
    messages,
    addSuccess: (text, payload) => addNotification('success', text, payload),
    addError: (text, payload) => addNotification('error', text, payload),
    addInfo: (text, payload) => addNotification('info', text, payload),
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  return useContext(NotificationContext);
}


