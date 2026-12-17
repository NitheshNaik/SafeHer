/** Opens the phone's messages app with the text filled in. iOS wants a different format for groups. */
export function smsLink(phones, text, ios = false) {
  const body = encodeURIComponent(text);
  if (!ios) return `sms:${phones.join(",")}?body=${body}`;
  return phones.length === 1
    ? `sms:${phones[0]}&body=${body}`
    : `sms:/open?addresses=${phones.join(",")}&body=${body}`;
}

export const whatsappLink = (phone, text) =>
  `https://wa.me/${phone.replace("+", "")}?text=${encodeURIComponent(text)}`;

export const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
