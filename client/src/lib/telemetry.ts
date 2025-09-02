// Basic telemetry tracking for analytics
export function track(event: string, props: Record<string, any> = {}) {
  // No-op unless GA/META present
  if (import.meta.env.VITE_GA4_ID && window.gtag) {
    window.gtag("event", event, props);
  }
  
  // Also log to console in development for debugging
  if (import.meta.env.DEV) {
    console.log('[Telemetry]', event, props);
  }
}

// Common events for the story creation flow
export const telemetryEvents = {
  // Checkout flow
  checkoutStarted: (orderId: string, packageType: string) => 
    track('checkout_started', { orderId, packageType }),
  
  checkoutCompleted: (orderId: string, amount: number) =>
    track('checkout_completed', { orderId, amount }),
  
  // Order status tracking
  orderStatus: (orderId: string, status: string) =>
    track('order_status', { orderId, status }),
  
  orderReady: (orderId: string, duration: number) =>
    track('order_ready', { orderId, duration }),
  
  orderError: (orderId: string, error: string) =>
    track('order_error', { orderId, error }),
  
  // Story form
  storyFormSubmitted: (orderId: string) =>
    track('story_form_submitted', { orderId }),
  
  // Downloads
  pdfDownloaded: (orderId: string) =>
    track('pdf_downloaded', { orderId }),
  
  audioPlayed: (orderId: string) =>
    track('audio_played', { orderId })
};