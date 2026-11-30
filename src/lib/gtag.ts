declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
  }
}

export const GA_ADS_ID = "AW-18582901356";
const CONVERSION_LABEL = "AW-18582901356/uL_LCI_9xMIdEOykgp1F";

export function trackConversion(url?: string) {
  if (typeof window === "undefined" || !window.gtag) return;

  const callback = url
    ? () => {
        window.location.href = url;
      }
    : undefined;

  window.gtag("event", "conversion", {
    send_to: CONVERSION_LABEL,
    value: 1.0,
    currency: "MXN",
    event_callback: callback,
  });
}
