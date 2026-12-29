import { z } from "zod";

// Prevent Zod's Function probe and code generation in the browser.
// Server validation keeps its default fast path.
if (typeof window !== "undefined") z.config({ jitless: true });

export { z };
