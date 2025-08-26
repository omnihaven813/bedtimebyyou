import type { Express } from "express";
import { createServer, type Server } from "http";
import Stripe from "stripe";
import OpenAI from "openai";
import PDFDocument from "pdfkit";
import { storage } from "./storage";
import { storyFormSchema, freeTrialSchema } from "@shared/schema";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}

if (!process.env.OPENAI_API_KEY) {
  throw new Error('Missing required OpenAI API key: OPENAI_API_KEY');
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-07-30.basil",
});

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Simple in-memory storage for free trials
const freeTrials = new Map<string, any>();

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Create Stripe checkout session
  app.post("/api/create-checkout-session", async (req, res) => {
    try {
      const { hasIllustration = false, storyCount = 1 } = req.body;
      
      let amount = 700; // Base price $7.00 in cents
      
      if (hasIllustration) {
        amount += 300; // +$3.00 for illustration
      }
      
      if (storyCount === 3) {
        amount = 1200; // $12.00 for 3-story pack
        if (hasIllustration) {
          amount += 300; // Still +$3.00 for illustrations
        }
      }

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: storyCount === 3 ? '3-Story Adventure Pack' : 'Personalized Bedtime Story',
                description: hasIllustration ? 'Includes illustrated cover' : 'Custom story featuring your child',
              },
              unit_amount: amount,
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${process.env.FRONTEND_URL || 'http://localhost:5000'}/story-form?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:5000'}/cancel`,
        metadata: {
          hasIllustration: hasIllustration.toString(),
          storyCount: storyCount.toString(),
        }
      });

      // Store order in our system
      await storage.createStoryOrder({
        stripeSessionId: session.id,
        childName: "", // Will be filled after form submission
        age: 0,
        interests: "",
        occasion: "",
        tone: "gentle",
        hasIllustration,
        storyCount,
        totalAmount: amount,
      });

      res.json({ sessionId: session.id, url: session.url });
    } catch (error: any) {
      console.error('Error creating checkout session:', error);
      res.status(500).json({ message: "Error creating checkout session: " + error.message });
    }
  });

  // Submit story details and generate story
  app.post("/api/submit-story-form", async (req, res) => {
    try {
      const { sessionId, ...formData } = req.body;
      
      // Validate form data
      const validatedData = storyFormSchema.parse(formData);
      
      // Get order by session ID
      const order = await storage.getStoryOrderBySessionId(sessionId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // Update order with story details
      const updatedOrder = await storage.updateStoryOrder(order.id, {
        ...validatedData,
        status: "processing"
      });

      // Start story generation (don't wait for completion)
      generateStoryAsync(updatedOrder);

      res.json({ success: true, orderId: updatedOrder.id });
    } catch (error: any) {
      console.error('Error submitting story form:', error);
      res.status(400).json({ message: error.message || "Invalid form data" });
    }
  });

  // Check story generation status
  app.get("/api/story-status/:orderId", async (req, res) => {
    try {
      const { orderId } = req.params;
      const order = await storage.getStoryOrder(orderId);
      
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      res.json({
        status: order.status,
        storyContent: order.storyContent,
        illustrationUrl: order.illustrationUrl,
        pdfUrl: order.pdfUrl
      });
    } catch (error: any) {
      console.error('Error checking story status:', error);
      res.status(500).json({ message: "Error checking story status" });
    }
  });

  // Generate free trial story
  app.post("/api/generate-free-trial", async (req, res) => {
    try {
      const validatedData = freeTrialSchema.parse(req.body);
      
      const trialId = randomUUID();
      const trial = {
        id: trialId,
        ...validatedData,
        status: "processing",
        storyContent: null,
        createdAt: new Date(),
      };
      
      freeTrials.set(trialId, trial);
      
      // Start story generation (don't wait for completion)
      generateFreeTrialAsync(trial);
      
      res.json({ success: true, storyId: trialId });
    } catch (error: any) {
      console.error('Error generating free trial:', error);
      res.status(400).json({ message: error.message || "Invalid form data" });
    }
  });

  // Check free trial status
  app.get("/api/trial-status/:storyId", async (req, res) => {
    try {
      const { storyId } = req.params;
      const trial = freeTrials.get(storyId);
      
      if (!trial) {
        return res.status(404).json({ message: "Trial story not found" });
      }

      res.json({
        status: trial.status,
        storyContent: trial.storyContent,
        childName: trial.childName
      });
    } catch (error: any) {
      console.error('Error checking trial status:', error);
      res.status(500).json({ message: "Error checking trial status" });
    }
  });

  // Download PDF
  app.get("/api/download-pdf/:orderId", async (req, res) => {
    try {
      const { orderId } = req.params;
      const order = await storage.getStoryOrder(orderId);
      
      if (!order || !order.storyContent) {
        return res.status(404).json({ message: "Story not found or not ready" });
      }

      // Generate PDF on the fly
      const pdfBuffer = await generatePDF(order);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${order.childName}-story.pdf"`);
      res.send(pdfBuffer);
    } catch (error: any) {
      console.error('Error downloading PDF:', error);
      res.status(500).json({ message: "Error generating PDF" });
    }
  });

  // Async story generation function
  async function generateStoryAsync(order: any) {
    try {
      console.log(`Generating story for order ${order.id}`);
      
      // Generate story using OpenAI
      const storyPrompt = `
SYSTEM: You are a professional children's author. Write a heartwarming, original, age-appropriate bedtime story.

RULES:
- 600–800 words, simple sentences, ${order.tone} tone
- Use the child's name "${order.childName}" at least 4 times
- Include interests: ${order.interests}
- Age-appropriate for ${order.age} years old
- Gently teach one lesson (kindness, patience, courage, or gratitude)
- No scary content
- End with a calm bedtime closure: "The End."
- Start with a short, charming TITLE line, then the story
${order.occasion ? `- Incorporate the special occasion: ${order.occasion}` : ''}
      `.trim();

      const storyResponse = await openai.chat.completions.create({
        model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025
        messages: [{ role: "user", content: storyPrompt }],
        max_tokens: 1500,
      });

      const storyContent = storyResponse.choices[0].message.content || "";
      
      let illustrationUrl = null;
      
      // Generate illustration if requested
      if (order.hasIllustration) {
        console.log(`Generating illustration for order ${order.id}`);
        const illustrationPrompt = `Children's storybook cover illustration of ${order.childName} with ${order.interests}. Whimsical, kid-friendly, Pixar style, no text.`;
        
        const imageResponse = await openai.images.generate({
          model: "dall-e-3",
          prompt: illustrationPrompt,
          n: 1,
          size: "1024x1024",
          quality: "standard",
        });

        illustrationUrl = imageResponse.data?.[0]?.url || null;
      }

      // Update order with generated content
      await storage.updateStoryOrder(order.id, {
        storyContent,
        illustrationUrl,
        status: "completed"
      });

      console.log(`Story generation completed for order ${order.id}`);
    } catch (error: any) {
      console.error(`Error generating story for order ${order.id}:`, error);
      await storage.updateStoryOrder(order.id, { status: "failed" });
    }
  }

  // Free trial story generation function
  async function generateFreeTrialAsync(trial: any) {
    try {
      console.log(`Generating free trial story for ${trial.id}`);
      
      const storyPrompt = `
SYSTEM: You are a professional children's author. Write a SHORT, heartwarming preview story for a free trial.

RULES:
- EXACTLY 150-200 words maximum
- Simple sentences, gentle tone
- Use the child's name "${trial.childName}" at least 3 times
- Include their interest: ${trial.interests}
- Age-appropriate for ${trial.age} years old
- One simple lesson about friendship or kindness
- End with "To be continued..." to encourage full story purchase
- Start with a short, charming TITLE line, then the story
      `.trim();

      const storyResponse = await openai.chat.completions.create({
        model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025
        messages: [{ role: "user", content: storyPrompt }],
        max_tokens: 500,
      });

      const storyContent = storyResponse.choices[0].message.content || "";
      
      // Update trial with generated content
      trial.storyContent = storyContent;
      trial.status = "completed";
      freeTrials.set(trial.id, trial);

      console.log(`Free trial story generation completed for ${trial.id}`);
    } catch (error: any) {
      console.error(`Error generating free trial story for ${trial.id}:`, error);
      trial.status = "failed";
      freeTrials.set(trial.id, trial);
    }
  }

  // PDF generation function
  async function generatePDF(order: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50 });
        const chunks: Buffer[] = [];

        doc.on('data', (chunk: Buffer) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));

        // Extract title from story content
        const lines = order.storyContent.split('\n');
        const title = lines[0] || `${order.childName}'s Special Story`;
        const storyText = lines.slice(1).join('\n').trim();

        // Cover page
        doc.fontSize(24).font('Helvetica-Bold');
        doc.text(title, 50, 100, { align: 'center', width: doc.page.width - 100 });
        
        doc.fontSize(16).font('Helvetica');
        doc.text(`A personalized story for ${order.childName}`, 50, 180, { align: 'center', width: doc.page.width - 100 });
        
        if (order.illustrationUrl) {
          // In a real app, you'd download and embed the image
          doc.fontSize(12).font('Helvetica-Oblique');
          doc.text('(Illustrated cover would appear here)', 50, 250, { align: 'center', width: doc.page.width - 100 });
        }

        // Add new page for story
        doc.addPage();
        
        // Story content
        doc.fontSize(12).font('Helvetica');
        doc.text(storyText, 50, 50, {
          width: doc.page.width - 100,
          align: 'left',
          lineGap: 5
        });

        // Footer
        doc.fontSize(10).font('Helvetica-Oblique');
        doc.text(`Created with love by Starlight Stories`, 50, doc.page.height - 50, {
          width: doc.page.width - 100,
          align: 'center'
        });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  const httpServer = createServer(app);
  return httpServer;
}
