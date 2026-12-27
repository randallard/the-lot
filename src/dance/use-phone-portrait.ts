import { useEffect, useState } from "react";

const PORTRAIT = "(orientation: portrait) and (max-width: 700px)";

/** Whether this is a phone held upright, kept up to date as it turns. */
export function usePhonePortrait(): boolean {
  const [is, setIs] = useState(() => window.matchMedia(PORTRAIT).matches);
  useEffect(() => {
    const q = window.matchMedia(PORTRAIT);
    const on = () => { setIs(q.matches); };
    q.addEventListener("change", on);
    return () => { q.removeEventListener("change", on); };
  }, []);
  return is;
}
