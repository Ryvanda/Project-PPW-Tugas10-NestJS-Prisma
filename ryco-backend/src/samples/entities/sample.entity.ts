import type { SampleStatus } from '../constants/sample-options.constant.js';

export class Sample {
  id: string;
  buyerName: string;
  companyName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  postalCode: string;
  shippingAddress: string;
  courierService: string;
  trackingAwb: string;
  commodity: string;
  grade: string;
  sampleWeight: string;
  weightGrams: number;
  requiresCoa: boolean;
  packagingType: string;
  dispatchNotes: string;
  requestDate: string;
  status: SampleStatus;
  createdAt: Date;
  updatedAt: Date;
}
