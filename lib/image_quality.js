/**
 * Image quality evaluation and smart retry policies
 * Determines if generated images meet quality standards
 */

const SIM_THRESHOLD = parseFloat(process.env.SIM_THRESHOLD || '0.86');
const FACE_CONFIDENCE_MIN = parseFloat(process.env.FACE_CONFIDENCE_MIN || '0.75');
const CLUTTER_SCORE_MAX = parseFloat(process.env.CLUTTER_SCORE_MAX || '0.4');
const MAX_RETRIES = parseInt(process.env.IMAGE_MAX_RETRIES || '1');

/**
 * Evaluate image quality based on multiple metrics
 * @param {Object} metrics - Quality metrics
 * @param {number} metrics.similarity - Cosine similarity to baseline (0-1)
 * @param {number} metrics.faceConfidence - Face clarity/prominence (0-1)
 * @param {number} metrics.backgroundClutterScore - Background complexity (0-1, lower is better)
 * @returns {{pass: boolean, reason: string, wantRetry: boolean}}
 */
export function evaluateImage(metrics) {
  const { similarity, faceConfidence, backgroundClutterScore } = metrics;
  
  // Check each criterion
  const similarityPass = similarity >= SIM_THRESHOLD;
  const facePass = faceConfidence >= FACE_CONFIDENCE_MIN;
  const clutterPass = backgroundClutterScore <= CLUTTER_SCORE_MAX;
  
  // Overall pass requires all criteria
  const pass = similarityPass && facePass && clutterPass;
  
  // Determine failure reason
  let reason = '';
  if (!pass) {
    const failures = [];
    if (!similarityPass) {
      failures.push(`low similarity (${similarity.toFixed(2)} < ${SIM_THRESHOLD})`);
    }
    if (!facePass) {
      failures.push(`low face confidence (${faceConfidence.toFixed(2)} < ${FACE_CONFIDENCE_MIN})`);
    }
    if (!clutterPass) {
      failures.push(`high background clutter (${backgroundClutterScore.toFixed(2)} > ${CLUTTER_SCORE_MAX})`);
    }
    reason = `Quality check failed: ${failures.join(', ')}`;
  } else {
    reason = 'All quality metrics passed';
  }
  
  // Want retry if failed and similarity is particularly low
  const wantRetry = !pass && (similarity < SIM_THRESHOLD * 0.9);
  
  return { pass, reason, wantRetry };
}

/**
 * Generate retry prompt modifiers for quality improvement
 * @param {Object} failureMetrics - What failed in the previous attempt
 * @returns {string} Additional prompt text to improve quality
 */
export function getRetryModifiers(failureMetrics) {
  const modifiers = [];
  
  if (failureMetrics.similarity < SIM_THRESHOLD) {
    modifiers.push('maintain exact character features from reference');
    modifiers.push('match hair color and style precisely');
    modifiers.push('keep same outfit colors and style');
  }
  
  if (failureMetrics.faceConfidence < FACE_CONFIDENCE_MIN) {
    modifiers.push('tight framing on face');
    modifiers.push('bright eyes with subtle smile');
    modifiers.push('clear facial features');
    modifiers.push('soft flattering lighting on face');
  }
  
  if (failureMetrics.backgroundClutterScore > CLUTTER_SCORE_MAX) {
    modifiers.push('minimal background detail');
    modifiers.push('clean simple background');
    modifiers.push('focus entirely on character');
  }
  
  // Always add consistency helpers
  modifiers.push('reuse same character seed');
  modifiers.push('match descriptor exactly');
  
  return modifiers.join('; ');
}

/**
 * Determine if retry should be attempted
 * @param {number} currentRetries - Number of retries already attempted
 * @param {boolean} wantRetry - Whether retry is recommended
 * @returns {boolean} True if should retry
 */
export function shouldRetry(currentRetries, wantRetry) {
  return wantRetry && currentRetries < MAX_RETRIES;
}

/**
 * Generate quality status tag for tracking
 * @param {Object} metrics - Quality metrics
 * @param {boolean} wasRetried - Whether image was retried
 * @returns {string} Status tag
 */
export function getQualityStatus(metrics, wasRetried) {
  const evaluation = evaluateImage(metrics);
  
  if (evaluation.pass) {
    return wasRetried ? 'passed_after_retry' : 'passed';
  }
  
  // Determine primary issue
  if (metrics.similarity < SIM_THRESHOLD) {
    return 'low_similarity';
  }
  if (metrics.faceConfidence < FACE_CONFIDENCE_MIN) {
    return 'low_face_confidence';
  }
  if (metrics.backgroundClutterScore > CLUTTER_SCORE_MAX) {
    return 'high_clutter';
  }
  
  return 'failed_quality_check';
}

/**
 * Format quality metrics for storage
 * @param {Object} metrics - Raw metrics
 * @param {number} retryCount - Number of retries
 * @param {string} status - Quality status
 * @returns {Object} Formatted metrics for database
 */
export function formatQualityMetrics(metrics, retryCount, status) {
  return {
    similarity: parseFloat(metrics.similarity?.toFixed(3) || 0),
    faceConfidence: parseFloat(metrics.faceConfidence?.toFixed(3) || 0),
    backgroundClutter: parseFloat(metrics.backgroundClutterScore?.toFixed(3) || 0),
    retried: retryCount > 0,
    retryCount,
    status,
    timestamp: new Date().toISOString(),
    thresholds: {
      similarity: SIM_THRESHOLD,
      faceConfidence: FACE_CONFIDENCE_MIN,
      backgroundClutter: CLUTTER_SCORE_MAX
    }
  };
}

export default {
  evaluateImage,
  getRetryModifiers,
  shouldRetry,
  getQualityStatus,
  formatQualityMetrics,
  SIM_THRESHOLD,
  FACE_CONFIDENCE_MIN,
  CLUTTER_SCORE_MAX,
  MAX_RETRIES
};