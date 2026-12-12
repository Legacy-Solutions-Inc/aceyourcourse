import { act } from "@testing-library/react";
import { startTransition } from "react";

// The Next router's refresh() and push() each start a transition that ends
// once the page they read arrives. React entangles every transition still
// running, so a slow page read keeps a form's own useTransition pending too
// (UAT V-01, V-02, M-08). `hangingRouterCall` stands in for that read: a
// transition that doesn't end until the test is over.

const hanging: (() => void)[] = [];

/** A router call whose page never arrives while the test runs. */
export function hangingRouterCall(): void {
  startTransition(() => new Promise<void>((resolve) => hanging.push(resolve)));
}

/** Ends every hanging router call, so one test's never leaks into the next (call in afterEach). */
export async function endHangingRouterCalls(): Promise<void> {
  await act(async () => {
    for (const end of hanging.splice(0)) end();
  });
}
