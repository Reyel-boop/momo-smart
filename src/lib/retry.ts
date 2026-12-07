/**
 * Weak school Wi-Fi drops requests. These helpers send a save again when
 * the connection failed (not when the server said no), and give a clear
 * message if it still can't get through.
 */
export const NETWORK_MESSAGE =
  "Not sent: the internet connection dropped. Check the Wi-Fi (or use mobile data), then tap again. Your saved answers are safe.";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Retries a server action that threw (network failure) up to 4 times. */
export async function withRetry<T>(
  run: () => Promise<T>,
  network: T,
): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await run();
    } catch (error) {
      if (i >= 4) {
        console.error("[network] gave up after retries", error);
        return network;
      }
      await wait(1000 * 2 ** i);
    }
  }
}

/** React Query `retry` for tRPC mutations: only when no answer came back. */
export const retryNetwork = (count: number, error: unknown) =>
  count < 4 && !(error as { data?: unknown } | null)?.data;
export const retryDelay = (attempt: number) => 1000 * 2 ** attempt;
