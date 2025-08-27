export function initEmail(): void;

export function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<void>;