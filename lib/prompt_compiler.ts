/**
 * Prompt compilation system for story and image generation
 * Uses template files from /prompts directory
 */

import fs from 'fs';
import path from 'path';

export interface PromptVariables {
  childName: string;
  age: number;
  interests: string;
  visualDescriptor: string;
  occasion?: string;
  sceneSnippet?: string;
  seriesBible?: string;
  lastRecap?: string;
  dayNumber?: number;
  gender?: string;
  pronouns?: { subj: string; obj: string; possAdj: string; poss: string };
  outfitDescriptor?: string;
}

/**
 * Load and compile story prompts with variables
 * Returns separate system and user messages for proper API formatting
 */
export async function compileStoryPrompt(
  type: 'oneoff' | 'episode' | 'sample',
  variables: PromptVariables
): Promise<{ system: string; user: string }> {
  try {
    // Load system prompt
    const systemPath = path.join(process.cwd(), 'prompts', 'story', 'system.md');
    let systemPrompt = '';
    if (fs.existsSync(systemPath)) {
      systemPrompt = fs.readFileSync(systemPath, 'utf-8').trim();
    } else {
      console.warn('System prompt not found, using default');
      systemPrompt = 'You are a master children\'s author writing bedtime stories with warm, imaginative prose.';
    }

    // Load user prompt template
    let userTemplate = '';
    if (type === 'episode') {
      const episodePath = path.join(process.cwd(), 'prompts', 'story', 'user_episode.md');
      if (fs.existsSync(episodePath)) {
        userTemplate = fs.readFileSync(episodePath, 'utf-8').trim();
      }
    } else {
      const oneoffPath = path.join(process.cwd(), 'prompts', 'story', 'user_oneoff.md');
      if (fs.existsSync(oneoffPath)) {
        userTemplate = fs.readFileSync(oneoffPath, 'utf-8').trim();
      }
    }

    // Fallback if template not found
    if (!userTemplate) {
      console.warn('User template not found, using fallback');
      userTemplate = `Write a magical bedtime story for {{childName}}, age {{age}}, who loves {{interests}}.
Character Visuals: {{visualDescriptor}}

Include the child's name naturally throughout the story.
Weave in visual details about their appearance.
Create a safe, age-appropriate adventure with a gentle life lesson.`;
    }

    // Import gender and outfit utilities
    const { getPronouns, getOutfitDescriptor, enhanceDescriptorWithOutfit } = await import('./gender_outfit_utils');
    
    // Compute pronouns if gender is provided
    const pronouns = variables.pronouns || (variables.gender ? getPronouns(variables.gender) : undefined);
    
    // Compute outfit descriptor if not provided
    const outfitDescriptor = variables.outfitDescriptor || getOutfitDescriptor(
      variables.interests,
      variables.sceneSnippet,
      variables.age
    );
    
    // Enhance visual descriptor with outfit if not already included
    const enhancedVisualDescriptor = enhanceDescriptorWithOutfit(
      variables.visualDescriptor,
      variables.interests,
      variables.sceneSnippet,
      variables.age
    );
    
    // Compile user prompt with enhanced variables
    const userPrompt = compileTemplate(userTemplate, {
      ...variables,
      visualDescriptor: enhancedVisualDescriptor,
      pronouns: pronouns ? `${pronouns.subj}/${pronouns.obj}` : 'they/them',
      outfitDescriptor
    });

    // Add sample-specific directive
    if (type === 'sample') {
      const sampleDirective = `\n\n**FREE SAMPLE TEASER REQUIREMENTS:**
Write a miniature but complete story for ${variables.childName}, age ${variables.age}.

**Strict Constraints:**
- Word count: 180-220 words (no more, no less)
- Mention "${variables.childName}" at least 4 times naturally
- Weave at least 2 visual details from Character Visuals naturally (no lists)
- Include a small, safe conflict (lost item, tricky puzzle, helping someone)
- Provide a cozy resolution that shows growth
- End with EXACTLY: "The End. To be continued..."

**Quality Standards:**
- Use master children's author prose with warm, imaginative language
- Age-appropriate vocabulary for ${variables.age}-year-old
- Include sensory details and gentle emotions
- Make it feel complete yet tantalizingly brief

Create a delightful teaser that showcases the full story quality.`;
      
      return {
        system: systemPrompt,
        user: userPrompt + sampleDirective
      };
    }

    return {
      system: systemPrompt,
      user: userPrompt
    };
  } catch (error) {
    console.error('Error compiling story prompt:', error);
    return {
      system: 'You are a master children\'s author writing bedtime stories.',
      user: `Write a magical bedtime story for ${variables.childName}, age ${variables.age}, who loves ${variables.interests}.`
    };
  }
}

/**
 * Load and compile image prompt with variables
 */
export function compileImagePrompt(
  role: 'cover' | 'lifestyle' | 'conflict' | 'resolution' | 'drift',
  variables: PromptVariables
): string {
  try {
    // Load image roles
    const rolesPath = path.join(process.cwd(), 'prompts', 'image', 'roles.json');
    let roles: any = {};
    if (fs.existsSync(rolesPath)) {
      const rolesData = fs.readFileSync(rolesPath, 'utf-8');
      roles = JSON.parse(rolesData);
    }

    // Get template for role
    const template = roles[role] || `Pixar-style illustration of {{childName}} with {{visualDescriptor}}.`;
    
    return compileTemplate(template, variables);
  } catch (error) {
    console.error('Error compiling image prompt:', error);
    return `Pixar-style illustration of ${variables.childName}`;
  }
}

/**
 * Compile template string with variables
 */
function compileTemplate(template: string, variables: PromptVariables): string {
  let compiled = template;
  
  // Replace all template variables
  compiled = compiled.replace(/{{childName}}/g, variables.childName);
  compiled = compiled.replace(/{{age}}/g, variables.age.toString());
  compiled = compiled.replace(/{{interests}}/g, variables.interests);
  compiled = compiled.replace(/{{visualDescriptor}}/g, variables.visualDescriptor);
  compiled = compiled.replace(/{{occasion}}/g, variables.occasion || '');
  compiled = compiled.replace(/{{sceneSnippet}}/g, variables.sceneSnippet || '');
  compiled = compiled.replace(/{{seriesBible}}/g, variables.seriesBible || '');
  compiled = compiled.replace(/{{lastRecap}}/g, variables.lastRecap || '');
  compiled = compiled.replace(/{{dayNumber}}/g, variables.dayNumber?.toString() || '');
  
  return compiled.trim();
}

/**
 * Extract scene snippet from story content
 */
export function extractSceneFromStory(storyContent: string): string {
  if (!storyContent) return '';
  
  // Look for action scenes in the story
  const actionPatterns = [
    /[^.!?]*(?:playing|running|exploring|discovering|finding|building|creating|climbing|jumping|dancing)[^.!?]*[.!?]/gi,
    /[^.!?]*(?:magical|enchanted|sparkling|glowing|shimmering)[^.!?]*[.!?]/gi,
    /[^.!?]*(?:adventure|journey|quest|search)[^.!?]*[.!?]/gi
  ];
  
  for (const pattern of actionPatterns) {
    const matches = storyContent.match(pattern);
    if (matches && matches.length > 0) {
      return matches[0].trim().replace(/[.!?]+$/, '');
    }
  }
  
  // Fallback: use first sentence
  const sentences = storyContent.split(/[.!?]+/);
  return sentences[1] || sentences[0] || '';
}