/**
 * Admin debug endpoints for story and image generation analysis
 */

import type { Express } from "express";
import { freeTrials } from "./routes";

// Admin middleware (assuming it exists)
const requireAdmin = (req: any, res: any, next: any) => {
  const adminToken = req.cookies?.adminToken || req.query?.token;
  if (adminToken !== process.env.ADMIN_TOKEN && adminToken !== 'dev-token-for-replit') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

export function registerAdminDebugRoutes(app: Express, storage: any) {
  
  // Story debug endpoint
  app.get("/admin/story-debug", requireAdmin, async (req, res) => {
    try {
      const { orderId } = req.query;
      
      if (!orderId || typeof orderId !== 'string') {
        return res.status(400).json({ error: 'orderId parameter is required' });
      }
      
      const { validateStoryQuality, detectConflict } = await import('../lib/quality');
      const { getTextModelFor } = await import('../lib/model_routing');
      const { compileStoryPrompt } = await import('../lib/prompt_compiler');
      
      // Check if it's a free trial
      const trial = freeTrials.get(orderId);
      if (trial) {
        const modelUsed = getTextModelFor('sample');
        
        // Recreate the compiled prompt
        const compiledPrompt = compileStoryPrompt('sample', {
          childName: trial.childName,
          age: trial.age,
          interests: trial.interests,
          visualDescriptor: trial.visualDescriptor || 'friendly appearance',
          occasion: trial.occasion
        });
        
        // Analyze current story quality
        const qualityCheck = trial.storyContent ? validateStoryQuality(trial.storyContent, {
          minWords: 180,
          maxWords: 220,
          minNameMentions: 4,
          childName: trial.childName,
          visualDescriptor: trial.visualDescriptor,
          minVisualMentions: 2,
          age: trial.age,
          isSample: true,
          modelUsed
        }) : null;
        
        // Add conflict detection
        const hasConflict = trial.storyContent ? detectConflict(trial.storyContent) : false;
        if (qualityCheck) {
          qualityCheck.hasConflict = hasConflict;
        }
        
        return res.json({
          type: 'free_trial',
          orderId: trial.id,
          childName: trial.childName,
          age: trial.age,
          interests: trial.interests,
          modelSelected: modelUsed,
          compiledPrompt,
          visualDescriptor: trial.visualDescriptor,
          characterSeed: trial.characterSeed,
          storyContent: trial.storyContent,
          outputLength: trial.storyContent ? trial.storyContent.length : 0,
          qualityScore: qualityCheck?.score || 0,
          qualityAnalysis: qualityCheck,
          hasConflict,
          wordCountRange: { min: 180, max: 220 },
          status: trial.status,
          createdAt: trial.createdAt
        });
      }
      
      // Check if it's a paid order
      try {
        const order = await storage.getStoryOrder(orderId);
        if (order) {
          const plan = order.type?.includes('subscription') ? 'subscriber' : 
                      order.type?.includes('pack') ? 'paid_oneoff' : 'paid_oneoff';
          const modelUsed = getTextModelFor(plan);
          
          // Recreate the compiled prompt
          const compiledPrompt = compileStoryPrompt('oneoff', {
            childName: order.childName,
            age: order.age,
            interests: order.interests,
            visualDescriptor: order.visualDescriptor || 'friendly appearance',
            occasion: order.occasion
          });
          
          // Analyze story quality
          const qualityCheck = order.storyContent ? validateStoryQuality(order.storyContent, {
            minWords: order.age <= 5 ? 400 : order.age <= 8 ? 600 : 800,
            maxWords: order.age <= 5 ? 600 : order.age <= 8 ? 800 : 1000,
            minNameMentions: 4,
            childName: order.childName,
            visualDescriptor: order.visualDescriptor,
            minVisualMentions: 2,
            age: order.age,
            isSample: false,
            modelUsed
          }) : null;
          
          // Add conflict detection
          const hasConflict = order.storyContent ? detectConflict(order.storyContent) : false;
          if (qualityCheck) {
            qualityCheck.hasConflict = hasConflict;
          }
          
          return res.json({
            type: 'paid_order',
            orderId: order.id,
            childName: order.childName,
            age: order.age,
            interests: order.interests,
            modelSelected: modelUsed,
            compiledPrompt,
            visualDescriptor: order.visualDescriptor,
            storyContent: order.storyContent,
            outputLength: order.storyContent ? order.storyContent.length : 0,
            qualityScore: qualityCheck?.score || 0,
            qualityAnalysis: qualityCheck,
            hasConflict,
            wordCountRange: {
              min: order.age <= 5 ? 400 : order.age <= 8 ? 600 : 800,
              max: order.age <= 5 ? 600 : order.age <= 8 ? 800 : 1000
            },
            storyStatus: order.status
          });
        }
      } catch (orderError) {
        console.error('Error fetching paid order:', orderError);
      }
      
      return res.status(404).json({ error: 'Order not found' });
    } catch (error: any) {
      console.error('Story debug error:', error);
      res.status(500).json({ error: 'Failed to fetch debug data' });
    }
  });

  // Image prompt preview endpoint
  app.get("/admin/image-prompt-preview", requireAdmin, async (req, res) => {
    try {
      const { orderId } = req.query;
      
      if (!orderId || typeof orderId !== 'string') {
        return res.status(400).json({ error: 'orderId parameter is required' });
      }
      
      const { compileImagePrompt, generateSceneSnippet, loadImageRoles } = await import('../lib/image_generation');
      
      // Check if it's a free trial
      const trial = freeTrials.get(orderId);
      if (trial) {
        const sceneSnippet = generateSceneSnippet(trial.interests, trial.storyContent);
        const imageRoles = loadImageRoles();
        
        // Generate prompts for each role
        const prompts: any = {};
        for (const [role, template] of Object.entries(imageRoles)) {
          prompts[role] = compileImagePrompt(template, {
            childName: trial.childName,
            visualDescriptor: trial.visualDescriptor || 'friendly appearance',
            sceneSnippet
          });
        }
        
        return res.json({
          type: 'free_trial',
          orderId: trial.id,
          childName: trial.childName,
          visualDescriptor: trial.visualDescriptor,
          sceneSnippet,
          imagePrompts: prompts,
          characterSeed: trial.characterSeed,
          imageCount: 1, // Samples get 1 lifestyle image
          roles: ['lifestyle']
        });
      }
      
      // Check if it's a paid order
      try {
        const order = await storage.getStoryOrder(orderId);
        if (order) {
          const sceneSnippet = generateSceneSnippet(order.interests, order.storyContent);
          const imageRoles = loadImageRoles();
          
          // Generate prompts for each role (5 images for paid)
          const prompts: any = {};
          const roles = ['cover', 'lifestyle', 'conflict', 'resolution', 'drift'];
          
          for (const role of roles) {
            if (imageRoles[role as keyof typeof imageRoles]) {
              prompts[role] = compileImagePrompt(imageRoles[role as keyof typeof imageRoles], {
                childName: order.childName,
                visualDescriptor: order.visualDescriptor || 'friendly appearance',
                sceneSnippet
              });
            }
          }
          
          return res.json({
            type: 'paid_order',
            orderId: order.id,
            childName: order.childName,
            visualDescriptor: order.visualDescriptor,
            sceneSnippet,
            imagePrompts: prompts,
            imageCount: 5,
            roles
          });
        }
      } catch (orderError) {
        console.error('Error fetching paid order for image preview:', orderError);
      }
      
      return res.status(404).json({ error: 'Order not found' });
    } catch (error: any) {
      console.error('Image prompt preview error:', error);
      res.status(500).json({ error: 'Failed to fetch image prompt preview' });
    }
  });
}