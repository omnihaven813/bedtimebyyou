import puppeteer from 'puppeteer';
import { URL } from 'url';

/**
 * Render a story to PDF using Puppeteer
 */
export async function renderStoryPdf(storyId: string): Promise<Buffer> {
  let browser;
  
  try {
    // Launch Puppeteer with optimized settings for PDFs
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--disable-dev-shm-usage',
        '--no-first-run',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding'
      ]
    });

    const page = await browser.newPage();
    
    // Set viewport for consistent rendering
    await page.setViewport({
      width: 816, // 8.5 inches at 96 DPI
      height: 1056, // 11 inches at 96 DPI
      deviceScaleFactor: 2 // For crisp images
    });

    // Construct the URL for the print template
    const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
    const printUrl = `${baseUrl}/story-print.html?id=${encodeURIComponent(storyId)}`;
    
    console.log(`[PDF] Navigating to: ${printUrl}`);
    
    // Navigate to the print template
    await page.goto(printUrl, {
      waitUntil: 'networkidle0', // Wait for all network requests to finish
      timeout: 30000
    });

    // Wait for the content to be fully loaded
    await page.waitForSelector('#pdf-root', { timeout: 10000 });
    
    // Wait a bit more for any dynamic content and images to load
    await page.waitForTimeout(2000);
    
    // Check if there's an error in the content
    const errorCheck = await page.evaluate(() => {
      const root = document.getElementById('pdf-root');
      return root?.textContent?.includes('Error:') || false;
    });
    
    if (errorCheck) {
      throw new Error('Error detected in story content');
    }

    console.log(`[PDF] Generating PDF for story ${storyId}`);
    
    // Generate PDF with high quality settings
    const pdf = await page.pdf({
      format: 'Letter',
      margin: {
        top: '0.6in',
        right: '0.6in',
        bottom: '0.6in',
        left: '0.6in'
      },
      printBackground: true, // Include CSS backgrounds and colors
      preferCSSPageSize: true, // Use CSS @page rules
      displayHeaderFooter: false, // We handle footer in CSS
      tagged: true, // For accessibility
      timeout: 30000
    });

    console.log(`[PDF] Successfully generated PDF for story ${storyId}, size: ${pdf.length} bytes`);
    
    return pdf;
    
  } catch (error) {
    console.error(`[PDF] Error generating PDF for story ${storyId}:`, error);
    throw new Error(`PDF generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

/**
 * Validate that a story exists before generating PDF
 */
export async function validateStoryForPdf(storyId: string): Promise<boolean> {
  try {
    const { storage } = await import('./storage');
    const story = await storage.getStoryOrder(storyId);
    
    if (!story) {
      return false;
    }
    
    // Check if story is completed or has content
    return story.status === 'completed' || !!story.storyContent;
  } catch (error) {
    console.error(`[PDF] Error validating story ${storyId}:`, error);
    return false;
  }
}