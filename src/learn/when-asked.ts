/** The dancing's a lot to bring in, and most visits don't come to it, so it's only loaded when it's wanted. */
import { lazy } from "react";

export const LearnScene = lazy(() => import("./LearnScene").then((m) => ({ default: m.LearnScene })));
