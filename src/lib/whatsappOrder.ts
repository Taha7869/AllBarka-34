import { buildHumanSupportWhatsAppUrl } from '../config/contacts';

/**
 * One-tap WhatsApp order (decision of 1 Dec 2026). The message uses fixed English field labels so the
 * n8n WhatsApp gateway can parse it and add a Sheet row when the customer actually sends it; nothing is
 * stored when the button is only tapped. Reference format: AB-WA-XXXXXX (base-36, upper case).
 */
export interface WhatsAppOrderLine {
  name: string;
  size: string;
  quantity: number;
  priceText: string;
  productUrl: string;
}

export function createWhatsAppOrderRef(random: () => number = Math.random): string {
  let ref = '';
  for (let index = 0; index < 6; index += 1) ref += Math.floor(random() * 36).toString(36);
  return `AB-WA-${ref.toUpperCase()}`;
}

export function buildWhatsAppOrderMessage(line: WhatsAppOrderLine, ref: string): string {
  return [
    'Assalam o Alaikum! I would like to order:',
    `Product: ${line.name}`,
    `Size: ${line.size}`,
    `Qty: ${line.quantity}`,
    `Price: ${line.priceText}`,
    `Link: ${line.productUrl}`,
    `Ref: ${ref}`,
  ].join('\n');
}

export function buildWhatsAppOrderUrl(line: WhatsAppOrderLine, ref: string = createWhatsAppOrderRef()): string {
  return buildHumanSupportWhatsAppUrl(buildWhatsAppOrderMessage(line, ref));
}
