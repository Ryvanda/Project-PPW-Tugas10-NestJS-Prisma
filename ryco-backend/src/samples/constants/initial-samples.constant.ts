import type { SampleStatus } from './sample-options.constant.js';

export interface SeedSampleInput {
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

export function createInitialSamples(): SeedSampleInput[] {
  const seedTimestamp = new Date('2026-10-24T08:00:00.000Z');
  return [
    {
      id: 'SMPL-101',
      buyerName: 'Hans Schneider',
      companyName: 'Bavaria Spices GmbH',
      email: 'h.schneider@bavariaspices.de',
      phone: '+49 170 882910',
      country: 'Germany',
      city: 'Hamburg',
      postalCode: '20457',
      shippingAddress:
        'Industriestrasse 42, Speicherstadt Warehouse #4, 20457 Hamburg, Germany',
      courierService: 'DHL Express International',
      trackingAwb: 'DHL-9482-1049-DE',
      commodity: 'Indonesian Nutmeg (Biji Pala)',
      grade: 'Grade A (Premium)',
      sampleWeight: '500 gram (Standard Evaluation Kit)',
      weightGrams: 500,
      requiresCoa: true,
      packagingType: 'Vacuum-Sealed Foil Bag + Outer Rigid Export Box',
      dispatchNotes:
        'Buyer requires low aflatoxin COA and volatile oil > 6.5%. Sample approved for air courier dispatch.',
      requestDate: '2026-10-22',
      status: 'Pending Review',
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: 'SMPL-102',
      buyerName: 'Kenji Tanaka',
      companyName: 'Nippon Food Trading Corp',
      email: 'k.tanaka@nipponfood.co.jp',
      phone: '+81 3 5555 0142',
      country: 'Japan',
      city: 'Tokyo',
      postalCode: '104-0045',
      shippingAddress:
        'Chuo-ku Tsukiji 4-14-1, Wholesale Center Bld 3F, Tokyo 104-0045, Japan',
      courierService: 'FedEx International Priority',
      trackingAwb: 'FDX-8831-5520-JP',
      commodity: 'Mace (Fuli / Bunga Pala)',
      grade: 'Grade A (Premium)',
      sampleWeight: '250 gram (Micro-Sample Kit)',
      weightGrams: 250,
      requiresCoa: true,
      packagingType: 'Nitrogen-Flushed Aluminum Pouch + Protective Outer Carton',
      dispatchNotes:
        'Sent via priority air courier for sensory and color pigment analysis.',
      requestDate: '2026-10-23',
      status: 'Shipped / Dispatched',
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: 'SMPL-103',
      buyerName: 'Pieter van Dijk',
      companyName: 'Rotterdam Commodity House B.V.',
      email: 'pvandijk@rotterdamspice.nl',
      phone: '+31 10 442 8890',
      country: 'Netherlands',
      city: 'Rotterdam',
      postalCode: '3089 JH',
      shippingAddress:
        'Waalhaven Zuidzijde 21, Haven 2210, 3089 JH Rotterdam, Netherlands',
      courierService: 'DHL Express International',
      trackingAwb: 'DHL-4412-9011-NL',
      commodity: 'Zanzibar Cloves (Cengkeh)',
      grade: 'Grade A (Premium)',
      sampleWeight: '1000 gram (1 kg Comparative Box)',
      weightGrams: 1000,
      requiresCoa: true,
      packagingType: 'Double Poly-Lined Vacuum Kraft Box',
      dispatchNotes:
        'Delivered and verified by buyer QA laboratory. Eugenol level verified at 82.4%.',
      requestDate: '2026-10-24',
      status: 'Delivered',
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: 'SMPL-104',
      buyerName: 'Sarah Jenkins',
      companyName: 'Hudson Botanical Imports LLC',
      email: 's.jenkins@hudsonbotanicals.com',
      phone: '+1 212 555 0199',
      country: 'United States',
      city: 'New York',
      postalCode: '10001',
      shippingAddress:
        '450 West 33rd Street, Suite 900, New York, NY 10001, United States',
      courierService: 'DHL Express International',
      trackingAwb: 'DHL-6219-4822-US',
      commodity: 'Cassia Vera Cinnamon (Kayu Manis)',
      grade: 'Grade B (Standard)',
      sampleWeight: '500 gram (Standard Evaluation Kit)',
      weightGrams: 500,
      requiresCoa: true,
      packagingType: 'Moisture-Proof Sealed Kraft Cylinder',
      dispatchNotes:
        'Awaiting US FDA Prior Notice approval before parcel dispatch.',
      requestDate: '2026-10-24',
      status: 'Pending Review',
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
  ];
}
