import QRCode from "qrcode";

// QR must encode ONLY the asset's safe public URL — never notes, cost, or user info (4.3)
export const generatePublicUrl = (assetCode) => {
  const base = process.env.FRONTEND_URL || "http://localhost:5173";
  return `${base}/assets/public/${assetCode}`;
};

export const generateQrDataUrl = async (publicUrl) => {
  try {
    return await QRCode.toDataURL(publicUrl, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 400,
    });
  } catch (err) {
    console.error("QR generation error:", err.message);
    throw new Error("QR code generate nahi ho saka");
  }
};