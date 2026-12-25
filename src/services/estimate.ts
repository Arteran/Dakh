import type { EstimateRequest } from '@/types/estimate';

export const estimateService = {
  /**
   * The only place that sends the request.
   *
   * NOT CONNECTED YET: nothing leaves the page and nothing is stored.
   * To connect it, POST `request` to the real endpoint here, throw if the answer is not ok, and return { sent: true }.
   * The form already handles all three outcomes: sent, not connected, failed.
   */
  async send(request: EstimateRequest): Promise<{ sent: boolean }> {
    void request;
    return { sent: false };
  },
};
