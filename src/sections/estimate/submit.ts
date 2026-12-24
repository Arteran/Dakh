import type { PanelCount } from '../../core/types';

export interface EstimateRequest {
  address: string;
  /** National number in international form: +380XXXXXXXXX. */
  phone: string;
  panelCount: PanelCount;
}

/**
 * The only place that sends the request.
 *
 * NOT CONNECTED YET: nothing leaves the page and nothing is stored.
 * To connect it, POST `request` to the real endpoint here, throw if the answer is not ok, and return { sent: true }.
 * The form already handles all three outcomes: sent, not connected, failed.
 */
export async function submitEstimate(request: EstimateRequest): Promise<{ sent: boolean }> {
  void request;
  return { sent: false };
}
