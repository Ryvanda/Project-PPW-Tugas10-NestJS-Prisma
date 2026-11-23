import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { parseWeightGrams } from './constants/sample-options.constant.js';
import { CreateSampleDto } from './dto/create-sample.dto.js';
import { UpdateSampleDto } from './dto/update-sample.dto.js';
import { Sample } from './entities/sample.entity.js';

export interface RemoveSampleResult {
  deleted: boolean;
  id: string;
  message: string;
  data: Sample;
}

function createInitialSamples(): Sample[] {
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

@Injectable()
export class SamplesService {
  private samples: Sample[] = createInitialSamples();
  private nextSequence = 105;

  create(createSampleDto: CreateSampleDto): Sample {
    if (createSampleDto.trackingAwb) {
      const normalizedAwb = createSampleDto.trackingAwb.trim().toLowerCase();
      const duplicateAwb = this.samples.find(
        (item) => item.trackingAwb.trim().toLowerCase() === normalizedAwb,
      );
      if (duplicateAwb) {
        throw new ConflictException(
          `Nomor resi (AWB) "${createSampleDto.trackingAwb}" sudah terdaftar di sistem.`,
        );
      }
    }

    const normalizedCompany = createSampleDto.companyName.trim().toLowerCase();
    const duplicatePending = this.samples.find(
      (item) =>
        item.companyName.trim().toLowerCase() === normalizedCompany &&
        item.commodity === createSampleDto.commodity &&
        item.grade === createSampleDto.grade &&
        item.status === 'Pending Review',
    );
    if (duplicatePending) {
      throw new ConflictException(
        `Permintaan sampel aktif untuk "${createSampleDto.companyName}" dengan komoditas "${createSampleDto.commodity}" (${createSampleDto.grade}) masih dalam antrean Pending Review.`,
      );
    }

    const buyerSlug =
      createSampleDto.buyerName
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '.')
        .replace(/[^a-z0-9.]/g, '') || 'buyer';
    const companySlug =
      createSampleDto.companyName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '') || 'importer';

    const now = new Date();
    const id = `SMPL-${this.nextSequence++}`;

    const newSample: Sample = {
      id,
      buyerName: createSampleDto.buyerName.trim(),
      companyName: createSampleDto.companyName.trim(),
      email: createSampleDto.email?.trim() || `${buyerSlug}@${companySlug}.com`,
      phone: createSampleDto.phone?.trim() || '+62 812-3456-7890',
      country: createSampleDto.country.trim(),
      city: createSampleDto.city?.trim() || 'Destination City',
      postalCode: createSampleDto.postalCode?.trim() || '10001',
      shippingAddress: createSampleDto.shippingAddress.trim(),
      courierService:
        createSampleDto.courierService?.trim() || 'DHL Express International',
      trackingAwb:
        createSampleDto.trackingAwb?.trim() ||
        `DHL-${Date.now().toString().slice(-6)}-ID`,
      commodity: createSampleDto.commodity,
      grade: createSampleDto.grade,
      sampleWeight: createSampleDto.sampleWeight,
      weightGrams:
        createSampleDto.weightGrams ??
        parseWeightGrams(createSampleDto.sampleWeight),
      requiresCoa: createSampleDto.requiresCoa ?? true,
      packagingType:
        createSampleDto.packagingType?.trim() ||
        'Vacuum-Sealed Foil Bag + Outer Rigid Export Box',
      dispatchNotes:
        createSampleDto.dispatchNotes?.trim() ||
        'Permintaan sampel baru dicatat. Menunggu verifikasi tim logistik dan penerbitan COA.',
      requestDate:
        createSampleDto.requestDate || now.toISOString().split('T')[0],
      status: createSampleDto.status ?? 'Pending Review',
      createdAt: now,
      updatedAt: now,
    };

    this.samples.unshift(newSample);
    return newSample;
  }

  findAll(status?: string, commodity?: string): Sample[] {
    let result = this.samples;

    if (status && status.trim() !== '') {
      const normalizedStatus = status.trim().toLowerCase();
      result = result.filter((item) =>
        item.status.toLowerCase().includes(normalizedStatus),
      );
    }

    if (commodity && commodity.trim() !== '') {
      const normalizedCommodity = commodity.trim().toLowerCase();
      result = result.filter((item) =>
        item.commodity.toLowerCase().includes(normalizedCommodity),
      );
    }

    return [...result];
  }

  findOne(id: string): Sample {
    const sample = this.samples.find((item) => item.id === id);
    if (!sample) {
      throw new NotFoundException(
        `Permintaan sampel dengan ID "${id}" tidak ditemukan.`,
      );
    }
    return sample;
  }

  update(id: string, updateSampleDto: UpdateSampleDto): Sample {
    const index = this.samples.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new NotFoundException(
        `Permintaan sampel dengan ID "${id}" tidak ditemukan.`,
      );
    }

    if (updateSampleDto.trackingAwb) {
      const normalizedAwb = updateSampleDto.trackingAwb.trim().toLowerCase();
      const duplicateAwb = this.samples.find(
        (item) =>
          item.id !== id &&
          item.trackingAwb.trim().toLowerCase() === normalizedAwb,
      );
      if (duplicateAwb) {
        throw new ConflictException(
          `Nomor resi (AWB) "${updateSampleDto.trackingAwb}" sudah terdaftar pada sampel lain.`,
        );
      }
    }

    const existing = this.samples[index];
    const nextSampleWeight =
      updateSampleDto.sampleWeight ?? existing.sampleWeight;
    const nextWeightGrams =
      updateSampleDto.weightGrams !== undefined
        ? updateSampleDto.weightGrams
        : updateSampleDto.sampleWeight
          ? parseWeightGrams(updateSampleDto.sampleWeight)
          : existing.weightGrams;

    const definedUpdates = Object.fromEntries(
      Object.entries(updateSampleDto).filter(([, value]) => value !== undefined),
    ) as Partial<Sample>;

    const updated = Object.assign(new Sample(), existing, definedUpdates, {
      sampleWeight: nextSampleWeight,
      weightGrams: nextWeightGrams,
      updatedAt: new Date(),
    });

    this.samples[index] = updated;
    return updated;
  }

  remove(id: string): RemoveSampleResult {
    const index = this.samples.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new NotFoundException(
        `Permintaan sampel dengan ID "${id}" tidak ditemukan.`,
      );
    }

    const [removed] = this.samples.splice(index, 1);
    return {
      deleted: true,
      id,
      message: `Permintaan sampel ${id} berhasil dihapus.`,
      data: removed,
    };
  }

  reset(): Sample[] {
    this.samples = createInitialSamples();
    this.nextSequence = 105;
    return [...this.samples];
  }
}
