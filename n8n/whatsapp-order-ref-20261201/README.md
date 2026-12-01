# WhatsApp order reference (AB-WA-…) — parse on arrival

Since 1 Dec 2026 the product page has an **Order on WhatsApp** button (also in the phone buy bar).
It opens WhatsApp with a prefilled message. Nothing is stored when the button is only tapped; a row
should be created only when the customer actually sends the message.

## Message format (fixed English labels, one field per line)

```
Assalam o Alaikum! I would like to order:
Product: Roasted Iranian Pistachios (Pista)
Size: 250g
Qty: 1
Price: Rs. 1,250
Link: https://allbarka.com/product/pista
Ref: AB-WA-7K2Q9D
```

Source: `src/lib/whatsappOrder.ts` (`buildWhatsAppOrderMessage`). Funnel event: `whatsapp_order_click`
(`src/lib/funnelTelemetry.ts`).

## n8n step to add in the WhatsApp inbound gateway (owner imports)

Add a **Code** node after the node that exposes the incoming text and sender, then an
**Append row** node to a Sheet tab such as `WhatsApp orders`:

```js
// Input: one incoming WhatsApp message. Adjust the two field names to your gateway's output.
const text = String($json.text ?? $json.body ?? '');
const from = String($json.from ?? $json.wa_id ?? '');
const ref = (text.match(/Ref:\s*(AB-WA-[A-Z0-9]{6})/) || [])[1];
if (!ref) return [];                       // not a website WhatsApp order
const field = (label) => ((text.match(new RegExp('^' + label + ':\\s*(.+)$', 'm')) || [])[1] || '').trim();
return [{ json: {
  ref,
  product: field('Product'),
  size: field('Size'),
  qty: Number(field('Qty')) || 1,
  price: field('Price'),
  link: field('Link'),
  phone: from,
  received_at: new Date().toISOString(),
  status: 'NEW',
}}];
```

Prices in the message are what the customer saw; confirm the live price before accepting the order.
