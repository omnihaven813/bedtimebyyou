// Referral code handling utilities

// Store referral code in localStorage when visiting with ?ref=CODE
export function storeReferralCode(refCode: string): void {
  if (refCode && refCode.trim()) {
    localStorage.setItem('ref_code', refCode.trim().toUpperCase());
    console.log('Referral code stored:', refCode.trim().toUpperCase());
  }
}

// Get stored referral code
export function getStoredReferralCode(): string | null {
  return localStorage.getItem('ref_code');
}

// Clear referral code (after successful order)
export function clearReferralCode(): void {
  localStorage.removeItem('ref_code');
}

// Check for referral code in URL and store it
export function checkAndStoreReferralFromURL(): void {
  const urlParams = new URLSearchParams(window.location.search);
  const refCode = urlParams.get('ref');
  
  if (refCode) {
    storeReferralCode(refCode);
  }
}