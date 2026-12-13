/* Digits only. Local 8-digit Omani numbers get the 968 country code. */
export function waNumber(number) {
  let d = String(number || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 8) d = "968" + d;
  return d;
}

/* Web link. api.whatsapp.com is used instead of wa.me because some networks block wa.me
   (the browser shows ERR_CONNECTION_RESET). It opens the same chat. */
export function waUrl(number) {
  const d = waNumber(number);
  return d ? `https://api.whatsapp.com/send?phone=${d}` : null;
}

/* Opens the WhatsApp app directly (needs WhatsApp installed on the device) */
export function waAppUrl(number) {
  const d = waNumber(number);
  return d ? `whatsapp://send?phone=${d}` : null;
}
