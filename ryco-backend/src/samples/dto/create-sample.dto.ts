import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import {
  COMMODITY_OPTIONS,
  GRADE_OPTIONS,
  SAMPLE_STATUS_OPTIONS,
  SAMPLE_WEIGHT_OPTIONS,
  type SampleStatus,
} from '../constants/sample-options.constant.js';

export class CreateSampleDto {
  @IsString({ message: 'Nama PIC / Buyer harus berupa teks.' })
  @IsNotEmpty({ message: 'Nama PIC / Buyer wajib diisi.' })
  @MinLength(3, { message: 'Nama PIC / Buyer minimal 3 karakter.' })
  buyerName: string;

  @IsString({ message: 'Nama perusahaan importir harus berupa teks.' })
  @IsNotEmpty({ message: 'Nama perusahaan importir wajib diisi.' })
  @MinLength(3, { message: 'Nama perusahaan importir minimal 3 karakter.' })
  companyName: string;

  @IsOptional()
  @IsEmail({}, { message: 'Format email bisnis tidak valid.' })
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'Nomor telepon / WhatsApp minimal 6 karakter.' })
  phone?: string;

  @IsString({ message: 'Negara tujuan harus berupa teks.' })
  @IsNotEmpty({ message: 'Negara tujuan ekspor wajib diisi.' })
  @MinLength(2, { message: 'Nama negara tujuan minimal 2 karakter.' })
  country: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  postalCode?: string;

  @IsString({ message: 'Alamat lengkap kurir harus berupa teks.' })
  @IsNotEmpty({ message: 'Alamat lengkap kurir pengiriman wajib diisi.' })
  @MinLength(10, {
    message: 'Alamat lengkap pengiriman minimal 10 karakter (cantumkan jalan, kode pos, dan kota).',
  })
  shippingAddress: string;

  @IsOptional()
  @IsString()
  courierService?: string;

  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'Nomor resi (AWB) minimal 6 karakter.' })
  trackingAwb?: string;

  @IsString()
  @IsIn(COMMODITY_OPTIONS, {
    message: `Komoditas harus salah satu dari: ${COMMODITY_OPTIONS.join(', ')}`,
  })
  commodity: string;

  @IsString()
  @IsIn(GRADE_OPTIONS, {
    message: `Grade kualitas harus salah satu dari: ${GRADE_OPTIONS.join(', ')}`,
  })
  grade: string;

  @IsString()
  @IsIn(SAMPLE_WEIGHT_OPTIONS, {
    message: `Ukuran paket sampel harus salah satu dari: ${SAMPLE_WEIGHT_OPTIONS.join(', ')}`,
  })
  sampleWeight: string;

  @IsOptional()
  @IsNumber({}, { message: 'Berat sampel (gram) harus berupa angka.' })
  @Min(100, { message: 'Berat sampel minimal 100 gram.' })
  @Max(10000, { message: 'Berat sampel maksimal 10000 gram.' })
  weightGrams?: number;

  @IsOptional()
  @IsBoolean({ message: 'Status kebutuhan COA harus bernilai boolean (true/false).' })
  requiresCoa?: boolean;

  @IsOptional()
  @IsString()
  packagingType?: string;

  @IsOptional()
  @IsString()
  dispatchNotes?: string;

  @IsOptional()
  @IsDateString({}, { message: 'requestDate harus berformat tanggal ISO valid (YYYY-MM-DD).' })
  requestDate?: string;

  @IsOptional()
  @IsIn(SAMPLE_STATUS_OPTIONS, {
    message: `Status harus salah satu dari: ${SAMPLE_STATUS_OPTIONS.join(', ')}`,
  })
  status?: SampleStatus;
}
