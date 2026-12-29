import { useEffect, useState } from "react";

/** Whether a media query holds, kept up to date as it changes. */
export function useMedia(query: string): boolean {
  const [is, setIs] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const q = window.matchMedia(query);
    const on = () => { setIs(q.matches); };
    q.addEventListener("change", on);
    return () => { q.removeEventListener("change", on); };
  }, [query]);
  return is;
}
