import * as QRCode from 'qrcode';
import * as bwipjs from 'bwip-js';

/**
 * Utility class for generating QR codes and barcodes
 * QR codes are generated using qrcode library
 * Barcodes are generated using bwip-js library (professional barcode generator)
 */
export class BarcodeUtil {
  /**
   * Generate QR code as data URL (base64 PNG image)
   * Based on national ID
   */
  static async generateQRCode(nationalId: string): Promise<string> {
    try {
      if (!nationalId || nationalId.trim() === '') {
        throw new Error('National ID is required for QR code generation');
      }

      // Generate QR code as data URL (base64 PNG)
      const qrCode = await QRCode.toDataURL(nationalId, {
        errorCorrectionLevel: 'H',
        type: 'image/png',
        width: 300,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });

      return qrCode;
    } catch (error) {
      throw new Error(`Failed to generate QR code: ${error.message}`);
    }
  }

  /**
   * Generate Code128 barcode as data URL (base64 PNG image)
   * Based on national ID
   * Uses bwip-js for professional, scannable barcode generation
   */
  static async generateBarcode(nationalId: string): Promise<string> {
    try {
      if (!nationalId || nationalId.trim() === '') {
        throw new Error('National ID is required for barcode generation');
      }

      // Generate Code128 barcode using bwip-js
      const png = await bwipjs.toBuffer({
        bcid: 'code128', // Code128 barcode type (most widely supported)
        text: nationalId, // The data to encode
        scale: 3, // 3x scaling for better readability
        height: 10, // Bar height in mm
      });

      // Convert PNG buffer to base64 data URL
      const base64 = (png as any).toString('base64');
      return `data:image/png;base64,${base64}`;
    } catch (error) {
      throw new Error(`Failed to generate barcode: ${error.message}`);
    }
  }

  /**
   * Generate both QR code and barcode in parallel
   * Returns both as base64 PNG images
   */
  static async generateBoth(
    nationalId: string,
  ): Promise<{ qr_code: string; barcode: string }> {
    try {
      const [qrCode, barcode] = await Promise.all([
        this.generateQRCode(nationalId),
        this.generateBarcode(nationalId),
      ]);

      return { qr_code: qrCode, barcode };
    } catch (error) {
      throw new Error(`Failed to generate codes: ${error.message}`);
    }
  }
}
