import type { PanelCount } from './choices';

export interface EstimateRequest {
  address: string;
  /** National number in international form: +380XXXXXXXXX. */
  phone: string;
  panelCount: PanelCount;
}

/** What the visitor typed. */
export interface EstimateFields {
  address: string;
  phone: string;
}

export interface EstimateAnswer {
  request: EstimateRequest;
  /** False while the form is not connected to anything. */
  sent: boolean;
}
