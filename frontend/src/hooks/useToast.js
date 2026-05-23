import { useState, useCallback } from "react";

let nextId = 0;

export function useToast() {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((message, type = "info", duration = 4000) => {
    const id = ++nextId;
    setToasts((prev) => [...prev, { id, message, type, duration }]);
  }, []);

  const remove  = useCallback((id) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);
  const error   = useCallback((msg) => push(msg, "error",   6000), [push]);
  const success = useCallback((msg) => push(msg, "success", 3500), [push]);
  const info    = useCallback((msg) => push(msg, "info",    3500), [push]);

  return { toasts, remove, error, success, info };
}