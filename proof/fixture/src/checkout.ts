import { retryDelayMs, shouldRetry } from "./retry.js";

export interface CheckoutRequest {
  cartId: string;
  paymentToken: string;
}

export async function checkout(request: CheckoutRequest): Promise<{ ok: boolean }> {
  let attempt = 0;
  while (shouldRetry(attempt, 3)) {
    const response = await fetch("/api/checkout", {
      method: "POST",
      body: JSON.stringify(request),
    });
    if (response.ok) return { ok: true };
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs(attempt)));
    attempt += 1;
  }
  return { ok: false };
}
