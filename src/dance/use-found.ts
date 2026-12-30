import { useEffect, useState } from "react";

/** What was found, once it has been, or undefined until then. `find` has to be the same function for as long as the question's the same, and null asks nothing. */
export function useFound<T>(find: (() => Promise<T>) | null): T | undefined {
  const [found, setFound] = useState<{ readonly by: () => Promise<T>; readonly it: T } | null>(null);
  useEffect(() => {
    if (find === null) return;
    let wanted = true;
    void find().then((it) => { if (wanted) setFound({ by: find, it }); });
    return () => { wanted = false; };
  }, [find]);
  return found !== null && found.by === find ? found.it : undefined;
}
