import { db } from "./db";
import { imageGenerations } from "@shared/schema";
import { eq, and, isNull, lte } from "drizzle-orm";

// Default retention period in days (can be overridden by ENV)
const DEFAULT_RETENTION_DAYS = 30;

export class DataRetentionService {
  private retentionDays: number;

  constructor() {
    this.retentionDays = parseInt(process.env.RAW_RETENTION_DAYS || String(DEFAULT_RETENTION_DAYS));
  }

  /**
   * Mark an image upload with consent timestamp and schedule deletion
   */
  async markConsentAndScheduleDeletion(imageId: string, retainForSeries = false) {
    const now = new Date();
    const deletionDate = new Date();
    
    // If not retaining for series, schedule deletion after retention period
    if (!retainForSeries) {
      deletionDate.setDate(deletionDate.getDate() + this.retentionDays);
    } else {
      // If retaining for series, don't schedule deletion (set far future date)
      deletionDate.setFullYear(deletionDate.getFullYear() + 10);
    }

    await db.update(imageGenerations)
      .set({
        consentTimestamp: now,
        retainForSeries,
        scheduledDeletionAt: deletionDate
      })
      .where(eq(imageGenerations.id, imageId));
  }

  /**
   * Process scheduled deletions for images past their retention period
   */
  async processScheduledDeletions() {
    const now = new Date();
    
    // Find images scheduled for deletion that haven't been deleted yet
    const imagesToDelete = await db.select()
      .from(imageGenerations)
      .where(
        and(
          lte(imageGenerations.scheduledDeletionAt, now),
          isNull(imageGenerations.deletedAt),
          eq(imageGenerations.retainForSeries, false)
        )
      );

    const deletionResults = [];
    
    for (const image of imagesToDelete) {
      try {
        // Mark the image as deleted in the database
        await this.deleteImageData(image.id);
        
        deletionResults.push({
          id: image.id,
          status: 'deleted',
          originalUrl: image.originalImageUrl
        });
      } catch (error) {
        console.error(`Failed to delete image ${image.id}:`, error);
        deletionResults.push({
          id: image.id,
          status: 'failed',
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }

    return {
      processed: deletionResults.length,
      deleted: deletionResults.filter(r => r.status === 'deleted').length,
      failed: deletionResults.filter(r => r.status === 'failed').length,
      results: deletionResults
    };
  }

  /**
   * Immediately delete image data for a specific user
   */
  async deleteUserImageData(userId: string, imageId?: string) {
    const whereClause = imageId 
      ? and(eq(imageGenerations.userId, userId), eq(imageGenerations.id, imageId))
      : eq(imageGenerations.userId, userId);

    const images = await db.select()
      .from(imageGenerations)
      .where(whereClause);

    const results = [];
    
    for (const image of images) {
      try {
        await this.deleteImageData(image.id);
        results.push({ id: image.id, status: 'deleted' });
      } catch (error) {
        results.push({ id: image.id, status: 'failed', error: error instanceof Error ? error.message : String(error) });
      }
    }

    return {
      totalImages: images.length,
      deleted: results.filter(r => r.status === 'deleted').length,
      failed: results.filter(r => r.status === 'failed').length,
      results
    };
  }

  /**
   * Mark image as deleted and clear sensitive URLs
   */
  private async deleteImageData(imageId: string) {
    // Update the record to mark as deleted and clear original image URL
    await db.update(imageGenerations)
      .set({
        deletedAt: new Date(),
        originalImageUrl: null, // Clear the original uploaded image
        // Keep generated images for completed stories
      })
      .where(eq(imageGenerations.id, imageId));
    
    // TODO: If using cloud storage, delete the actual file from storage here
    // For now, we're just clearing the URL reference
  }

  /**
   * Get retention status for user's images
   */
  async getUserRetentionStatus(userId: string) {
    const images = await db.select({
      id: imageGenerations.id,
      type: imageGenerations.type,
      consentTimestamp: imageGenerations.consentTimestamp,
      retainForSeries: imageGenerations.retainForSeries,
      scheduledDeletionAt: imageGenerations.scheduledDeletionAt,
      deletedAt: imageGenerations.deletedAt,
      createdAt: imageGenerations.createdAt
    })
    .from(imageGenerations)
    .where(eq(imageGenerations.userId, userId));

    const active = images.filter(img => !img.deletedAt);
    const deleted = images.filter(img => img.deletedAt);
    const retainedForSeries = active.filter(img => img.retainForSeries);
    const scheduledForDeletion = active.filter(img => 
      !img.retainForSeries && img.scheduledDeletionAt
    );

    return {
      totalImages: images.length,
      activeImages: active.length,
      deletedImages: deleted.length,
      retainedForSeries: retainedForSeries.length,
      scheduledForDeletion: scheduledForDeletion.length,
      retentionDays: this.retentionDays,
      images: images.map(img => ({
        id: img.id,
        type: img.type,
        status: img.deletedAt ? 'deleted' : 
                img.retainForSeries ? 'retained' : 
                'scheduled',
        consentDate: img.consentTimestamp,
        deletionDate: img.scheduledDeletionAt,
        deletedAt: img.deletedAt
      }))
    };
  }

  /**
   * Update retention preference for an image
   */
  async updateRetentionPreference(imageId: string, retainForSeries: boolean) {
    const deletionDate = new Date();
    
    if (!retainForSeries) {
      deletionDate.setDate(deletionDate.getDate() + this.retentionDays);
    } else {
      deletionDate.setFullYear(deletionDate.getFullYear() + 10);
    }

    await db.update(imageGenerations)
      .set({
        retainForSeries,
        scheduledDeletionAt: deletionDate
      })
      .where(eq(imageGenerations.id, imageId));
  }
}

export const dataRetentionService = new DataRetentionService();