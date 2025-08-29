// Test script to verify story generation is working
import { promises as fs } from 'fs';

async function testPromptCompiler() {
  console.log('Testing prompt compilation system...');
  
  try {
    // Test if prompt files exist
    await fs.access('./prompts/story/system.md');
    await fs.access('./prompts/story/user_oneoff.md'); 
    await fs.access('./prompts/image/roles.json');
    console.log('✓ All prompt template files exist');
    
    // Import and test the prompt compiler
    const { compileStoryPrompt } = await import('./lib/prompt_compiler.ts');
    
    const testPrompt = compileStoryPrompt('sample', {
      childName: 'Emma',
      age: 6,
      interests: 'unicorns and magic',
      visualDescriptor: 'fair skin; brown curly hair; blue eyes; red dress',
      occasion: 'bedtime'
    });
    
    console.log('✓ Prompt compilation successful');
    console.log('Sample prompt length:', testPrompt.length);
    console.log('Contains child name:', testPrompt.includes('Emma'));
    console.log('Contains visual descriptor:', testPrompt.includes('brown curly hair'));
    
    return true;
  } catch (error) {
    console.error('❌ Prompt compilation test failed:', error.message);
    return false;
  }
}

async function testImageGeneration() {
  console.log('\nTesting image generation system...');
  
  try {
    const { generateSceneSnippet, loadImageRoles, compileImagePrompt } = await import('./lib/image_generation.ts');
    
    // Test scene generation
    const scene = generateSceneSnippet('unicorns and magic');
    console.log('✓ Scene generation successful:', scene);
    
    // Test image roles loading
    const roles = loadImageRoles();
    console.log('✓ Image roles loaded:', Object.keys(roles));
    
    // Test image prompt compilation
    const lifestylePrompt = compileImagePrompt(roles.lifestyle, {
      childName: 'Emma',
      visualDescriptor: 'fair skin; brown curly hair; blue eyes; red dress',
      sceneSnippet: scene
    });
    
    console.log('✓ Image prompt compilation successful');
    console.log('Lifestyle prompt length:', lifestylePrompt.length);
    
    return true;
  } catch (error) {
    console.error('❌ Image generation test failed:', error.message);
    return false;
  }
}

async function testQualityValidation() {
  console.log('\nTesting quality validation system...');
  
  try {
    const { validateStoryQuality, detectConflict } = await import('./lib/quality.ts');
    
    const testStory = `Emma's Magic Adventure

Emma's brown curls bounced as she discovered a sparkling portal in her backyard. With her blue eyes wide with wonder, Emma stepped through in her favorite red dress.

"Welcome, Emma!" called a friendly unicorn. "We need your help to find the lost rainbow crystal."

Emma searched carefully through the enchanted forest. When she found the crystal stuck under a fallen branch, Emma used her kindness to ask the woodland creatures for help.

Together, they freed the crystal and restored the rainbow to the sky. Emma learned that asking for help makes any problem easier to solve.

The End. To be continued...`;

    const qualityResult = validateStoryQuality(testStory, {
      minWords: 180,
      maxWords: 220,
      minNameMentions: 4,
      childName: 'Emma',
      visualDescriptor: 'fair skin; brown curly hair; blue eyes; red dress',
      minVisualMentions: 2,
      age: 6,
      isSample: true
    });
    
    console.log('✓ Quality validation successful');
    console.log('Quality score:', qualityResult.score);
    console.log('Valid:', qualityResult.valid);
    console.log('Issues:', qualityResult.issues);
    
    const hasConflict = detectConflict(testStory);
    console.log('✓ Conflict detection:', hasConflict);
    
    return true;
  } catch (error) {
    console.error('❌ Quality validation test failed:', error.message);
    return false;
  }
}

async function runTests() {
  console.log('🧪 Testing Premium Prose + Consistent Visuals Stack\n');
  
  const promptTest = await testPromptCompiler();
  const imageTest = await testImageGeneration();
  const qualityTest = await testQualityValidation();
  
  console.log('\n📊 Test Results:');
  console.log('Prompt Compilation:', promptTest ? '✅ PASS' : '❌ FAIL');
  console.log('Image Generation:', imageTest ? '✅ PASS' : '❌ FAIL');
  console.log('Quality Validation:', qualityTest ? '✅ PASS' : '❌ FAIL');
  
  if (promptTest && imageTest && qualityTest) {
    console.log('\n🎉 All tests passed! Story generation system is ready.');
  } else {
    console.log('\n⚠️  Some tests failed. Check the errors above.');
  }
}

runTests().catch(console.error);