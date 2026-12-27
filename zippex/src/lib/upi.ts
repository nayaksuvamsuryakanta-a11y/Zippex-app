import QRCode from "qrcode";

export type UpiConfig = {
  vpaId: string;
  payeeName: string;
};

export function resolveUpiConfig(setting?: {
  upiVpaId?: string | null;
  upiPayeeName?: string | null;
}): UpiConfig {
  return {
    vpaId:
      setting?.upiVpaId?.trim() ||
      process.env.UPI_VPA_ID?.trim() ||
      "zippex.aul@upi",
    payeeName:
      setting?.upiPayeeName?.trim() ||
      process.env.UPI_PAYEE_NAME?.trim() ||
      "Zippex Aul",
  };
}

export function buildUpiIntentUrl(params: {
  vpaId: string;
  payeeName: string;
  amount: number;
  orderId: string;
}): string {
  const pa = encodeURIComponent(params.vpaId);
  const pn = encodeURIComponent(params.payeeName);
  const am = Number(params.amount).toFixed(2);
  const tn = encodeURIComponent(`Zippex-Order-${params.orderId}`);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 240,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });
}

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  paid: "UPI Paid",
  cod_collected: "COD Collected",
  failed: "Failed",
};
