import { useState, useEffect } from "react";
import { api } from "../services/api";

export function useHealth() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      try {
        const h = await api.health();
        if (mounted) setHealth(h);
      } catch {
        if (mounted) setHealth(null);
      }
    };
    check();
    const id = setInterval(check, 20_000);
    return () => { mounted = false; clearInterval(id); };
  }, []);

  return health;
}