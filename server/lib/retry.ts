export async function retry<T>(
  fn: () => Promise<T>, 
  tries = 3, 
  delay = 400
): Promise<T> {
  let lastError: any;
  
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      lastError = e;
      if (i < tries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
      }
    }
  }
  
  throw lastError;
}