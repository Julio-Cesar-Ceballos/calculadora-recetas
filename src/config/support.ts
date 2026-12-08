export const SUPPORT_CONFIG = {
  breb: {
    id: 'breb',
    title: 'Bre-B Colombia',
    description: 'Si esta app te ahorró tiempo o plata, puedes invitarme un café con una transferencia Bre-B.',
    key: '3147508365',
    holder: 'Julio Cesar Ceballos',
    actionLabel: 'Copiar llave',
    copiedMessage: 'Llave Bre-B copiada al portapapeles'
  },
  kofi: {
    id: 'kofi',
    title: 'Ko-fi',
    description: '¿Te fue útil? Invítame un café desde Ko-fi.',
    url: 'https://ko-fi.com/julioceballos',
    actionLabel: 'Abrir Ko-fi'
  },
  whatsapp: {
    id: 'whatsapp',
    title: 'WhatsApp',
    description: '¿Tienes una idea, encontraste un error o quieres un proyecto personalizado? Escríbeme por WhatsApp.',
    phone: '+573147508365',
    message: 'Hola, vi tu Calculadora de Rentabilidad y me gustaría hablarte de un proyecto.',
    actionLabel: 'Abrir chat'
  },
  socials: {
    linkedin: 'https://www.linkedin.com/in/julio-ceballos-a76603309/',
    instagram: '',
    facebook: '',
    x: '',
    youtube: '',
    blog: 'https://blog-julio-dev-vo6y.vercel.app/'
  }
} as const;

export function isBreBConfigured(key: string) {
  return key.trim().length > 0;
}

export function isKoFiConfigured(url: string) {
  return isHttpUrl(url);
}

export function isWhatsAppConfigured(phone: string) {
  return phone.replace(/\D/g, '').length >= 8;
}

export function isHttpUrl(url: string) {
  return /^https?:\/\/.+/.test(url.trim());
}

export function buildWhatsAppUrl(phone: string, message: string) {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('3')) digits = `57${digits}`;
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
