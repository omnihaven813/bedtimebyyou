// Analytics integration for GA4 and Meta Pixel
declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
    fbq: (...args: any[]) => void;
    _fbq: any;
  }
}

interface AnalyticsEvent {
  timestamp: string;
  eventName: string;
  platform: 'GA4' | 'Meta';
  payload: any;
}

// In-memory ring buffer for admin debug
class EventBuffer {
  private events: AnalyticsEvent[] = [];
  private maxSize = 20;

  add(event: AnalyticsEvent) {
    this.events.unshift(event);
    if (this.events.length > this.maxSize) {
      this.events.pop();
    }
  }

  getAll(): AnalyticsEvent[] {
    return [...this.events];
  }
}

const eventBuffer = new EventBuffer();

// Initialize Google Analytics 4
export const initGA4 = () => {
  const ga4Id = import.meta.env.VITE_GA4_ID;
  
  if (!ga4Id) {
    console.log('GA4_ID not configured - skipping Google Analytics');
    return;
  }

  // Add GA4 script
  const script1 = document.createElement('script');
  script1.async = true;
  script1.src = `https://www.googletagmanager.com/gtag/js?id=${ga4Id}`;
  document.head.appendChild(script1);

  // Initialize gtag
  const script2 = document.createElement('script');
  script2.textContent = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${ga4Id}');
  `;
  document.head.appendChild(script2);

  console.log('Google Analytics 4 initialized:', ga4Id);
};

// Initialize Meta Pixel
export const initMetaPixel = () => {
  const pixelId = import.meta.env.VITE_META_PIXEL_ID;
  
  if (!pixelId) {
    console.log('META_PIXEL_ID not configured - skipping Meta Pixel');
    return;
  }

  // Add Meta Pixel script
  const script = document.createElement('script');
  script.textContent = `
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', '${pixelId}');
    fbq('track', 'PageView');
  `;
  document.head.appendChild(script);

  // Add noscript pixel
  const noscript = document.createElement('noscript');
  const img = document.createElement('img');
  img.height = 1;
  img.width = 1;
  img.style.display = 'none';
  img.src = `https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`;
  noscript.appendChild(img);
  document.head.appendChild(noscript);

  console.log('Meta Pixel initialized:', pixelId);
};

// Track page views
export const trackPageView = (url: string) => {
  // GA4 Page View
  if (typeof window !== 'undefined' && window.gtag && import.meta.env.VITE_GA4_ID) {
    window.gtag('config', import.meta.env.VITE_GA4_ID, {
      page_path: url,
    });
    
    eventBuffer.add({
      timestamp: new Date().toISOString(),
      eventName: 'page_view',
      platform: 'GA4',
      payload: { page_path: url }
    });
  }

  // Meta Pixel Page View
  if (typeof window !== 'undefined' && window.fbq && import.meta.env.VITE_META_PIXEL_ID) {
    window.fbq('track', 'PageView');
    
    eventBuffer.add({
      timestamp: new Date().toISOString(),
      eventName: 'PageView',
      platform: 'Meta',
      payload: { page_path: url }
    });
  }
};

// Track lead generation (story form submission)
export const trackLead = (formData?: any) => {
  // GA4 Generate Lead
  if (typeof window !== 'undefined' && window.gtag && import.meta.env.VITE_GA4_ID) {
    window.gtag('event', 'generate_lead', {
      currency: 'USD',
      value: 7.00, // Base story value
    });
    
    eventBuffer.add({
      timestamp: new Date().toISOString(),
      eventName: 'generate_lead',
      platform: 'GA4',
      payload: { currency: 'USD', value: 7.00, form_data: formData }
    });
  }

  // Meta Pixel Lead
  if (typeof window !== 'undefined' && window.fbq && import.meta.env.VITE_META_PIXEL_ID) {
    window.fbq('track', 'Lead', {
      currency: 'USD',
      value: 7.00
    });
    
    eventBuffer.add({
      timestamp: new Date().toISOString(),
      eventName: 'Lead',
      platform: 'Meta',
      payload: { currency: 'USD', value: 7.00, form_data: formData }
    });
  }
};

// Track purchase completion
export const trackPurchase = (orderId: string, value: number, currency: string = 'USD') => {
  // GA4 Purchase
  if (typeof window !== 'undefined' && window.gtag && import.meta.env.VITE_GA4_ID) {
    window.gtag('event', 'purchase', {
      transaction_id: orderId,
      currency: currency,
      value: value,
    });
    
    eventBuffer.add({
      timestamp: new Date().toISOString(),
      eventName: 'purchase',
      platform: 'GA4',
      payload: { transaction_id: orderId, currency, value }
    });
  }

  // Meta Pixel Purchase
  if (typeof window !== 'undefined' && window.fbq && import.meta.env.VITE_META_PIXEL_ID) {
    window.fbq('track', 'Purchase', {
      currency: currency,
      value: value
    });
    
    eventBuffer.add({
      timestamp: new Date().toISOString(),
      eventName: 'Purchase',
      platform: 'Meta',
      payload: { currency, value, order_id: orderId }
    });
  }
};

// Get events for admin debug
export const getAnalyticsEvents = (): AnalyticsEvent[] => {
  return eventBuffer.getAll();
};

// Send events to server for server-side admin debug
export const syncEventsToServer = async () => {
  if (eventBuffer.getAll().length === 0) return;
  
  try {
    await fetch('/api/analytics-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: eventBuffer.getAll() })
    });
  } catch (error) {
    console.log('Analytics sync failed:', error);
  }
};