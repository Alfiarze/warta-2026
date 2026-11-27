import { headers } from "next/headers";
import QRCode from "qrcode";

/** Pełny adres formularza zapisu (z hosta, pod którym otwarto aplikację) i kod QR jako SVG. */
export async function signupLink(eventId?: number): Promise<{ url: string; svg: string }> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/zapis${eventId ? `?w=${eventId}` : ""}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#04243E", light: "#ffffff" } });
  return { url, svg };
}
