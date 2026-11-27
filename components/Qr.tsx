import QRCode from "qrcode";

/** Kod QR jako SVG renderowany na serwerze. */
export default async function Qr({ url, size = 240 }: { url: string; size?: number }) {
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#04243e", light: "#ffffff" } });
  return <div className="qr" style={{ width: size, height: size }} role="img" aria-label={`Kod QR: ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
