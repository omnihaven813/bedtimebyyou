import OpenAI from 'openai';

interface SafetyCheckResult {
  safe: boolean;
  reason?: string;
  details?: {
    faceCount?: number;
    hasMinor?: boolean;
    inappropriateContent?: boolean;
    multipleSubjects?: boolean;
  };
}

export async function performSafetyCheck(
  imageData: string,
  childName?: string,
  openai?: OpenAI
): Promise<SafetyCheckResult> {
  if (!openai || !process.env.ENABLE_SAFETY_CHECK) {
    // Safety check disabled or OpenAI not available
    return { safe: true };
  }

  try {
    console.log('[Safety] Performing image safety check...');
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a safety checker for a children's story app. Analyze images to ensure they are appropriate for conversion to children's story characters. 
          
          Check for:
          1. Number of faces/people in the image (should be exactly 1)
          2. Whether the subject appears to be a minor/child
          3. Any inappropriate or concerning content
          4. Multiple distinct subjects that would confuse character generation
          
          Respond in JSON format with these fields:
          {
            "safe": boolean,
            "faceCount": number,
            "hasMinor": boolean,
            "inappropriateContent": boolean,
            "multipleSubjects": boolean,
            "reason": "explanation if not safe"
          }`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: childName ? 
                `Check if this image is safe and appropriate for creating a children's story character named "${childName}". The image should contain only one child.` :
                "Check if this image is safe and appropriate for creating a children's story character."
            },
            {
              type: "image_url",
              image_url: {
                url: imageData,
                detail: "low" // Use low detail for faster safety checks
              }
            }
          ]
        }
      ],
      max_tokens: 200,
      temperature: 0.1
    });

    const content = response.choices[0]?.message?.content || '{}';
    let safetyData: any;
    
    try {
      safetyData = JSON.parse(content);
    } catch {
      // If JSON parsing fails, assume safe but log the issue
      console.warn('[Safety] Failed to parse safety check response:', content);
      return { safe: true };
    }

    // Determine if image is safe
    const result: SafetyCheckResult = {
      safe: safetyData.safe !== false,
      details: {
        faceCount: safetyData.faceCount,
        hasMinor: safetyData.hasMinor,
        inappropriateContent: safetyData.inappropriateContent,
        multipleSubjects: safetyData.multipleSubjects
      }
    };

    // Apply safety rules
    if (safetyData.inappropriateContent) {
      result.safe = false;
      result.reason = "The image contains inappropriate content for a children's story app.";
    } else if (safetyData.multipleSubjects || safetyData.faceCount > 1) {
      result.safe = false;
      result.reason = "Please upload an image with only one person. Multiple people in the image can confuse the character generation.";
    } else if (childName && !safetyData.hasMinor) {
      // If a child's name is provided but no minor is detected, warn but don't block
      console.warn('[Safety] Child name provided but no minor detected in image');
    }

    console.log('[Safety] Check result:', result);
    return result;

  } catch (error) {
    console.error('[Safety] Safety check failed:', error);
    // On error, default to safe to avoid blocking users
    return { safe: true };
  }
}

// Check for sensitive content in generated text
export function checkTextSafety(text: string): SafetyCheckResult {
  // Basic keyword filtering for inappropriate content
  const inappropriateKeywords = [
    // Add keywords to filter if needed
  ];

  const lowerText = text.toLowerCase();
  for (const keyword of inappropriateKeywords) {
    if (lowerText.includes(keyword)) {
      return {
        safe: false,
        reason: "Generated content contains inappropriate material."
      };
    }
  }

  return { safe: true };
}

// Sanitize file paths to prevent directory traversal
export function sanitizeFilePath(filepath: string): string {
  // Remove any directory traversal attempts
  return filepath.replace(/\.\./g, '').replace(/[^a-zA-Z0-9._-]/g, '_');
}

// Validate child name input
export function validateChildName(name: string): { valid: boolean; reason?: string } {
  if (!name || name.trim().length === 0) {
    return { valid: false, reason: "Child's name is required" };
  }

  if (name.length > 50) {
    return { valid: false, reason: "Name is too long (max 50 characters)" };
  }

  // Check for inappropriate characters
  if (!/^[a-zA-Z\s'-]+$/.test(name)) {
    return { valid: false, reason: "Name contains invalid characters" };
  }

  return { valid: true };
}