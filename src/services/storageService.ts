import { createClient } from '@supabase/supabase-js';
import logger from '../utils/logger.js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export interface SignedUrlOptions {
  expiresIn?: number;
}

export interface MultipartUploadResponse {
  uploadId: string;
  bucket: string;
  key: string;
}

export class StorageService {
  async getSignedDownloadUrl(storageKey: string, expiresIn: number = 3600): Promise<string> {
    try {
      const { data, error } = await supabase.storage
        .from(process.env.SUPABASE_STORAGE_BUCKET!)
        .createSignedUrl(storageKey, expiresIn);

      if (error) {
        throw error;
      }

      return data.signedUrl;
    } catch (error) {
      logger.error('Failed to generate signed download URL', { error, storageKey });
      throw error;
    }
  }

  async getSignedUploadUrl(storageKey: string, expiresIn: number = 3600): Promise<string> {
    try {
      const { data, error } = await supabase.storage
        .from(process.env.SUPABASE_STORAGE_BUCKET!)
        .createSignedUrl(storageKey, expiresIn, {
          transform: {
            width: 100,
            height: 100,
          },
        });

      if (error) {
        throw error;
      }

      return data.signedUrl;
    } catch (error) {
      logger.error('Failed to generate signed upload URL', { error, storageKey });
      throw error;
    }
  }

  async deleteFile(storageKey: string): Promise<void> {
    try {
      const { error } = await supabase.storage
        .from(process.env.SUPABASE_STORAGE_BUCKET!)
        .remove([storageKey]);

      if (error) {
        throw error;
      }
    } catch (error) {
      logger.error('Failed to delete file from storage', { error, storageKey });
      throw error;
    }
  }

  async fileExists(storageKey: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.storage
        .from(process.env.SUPABASE_STORAGE_BUCKET!)
        .list(storageKey);

      if (error) {
        return false;
      }

      return data.length > 0;
    } catch {
      return false;
    }
  }

  async initiateMultipartUpload(storageKey: string): Promise<string> {
    // Supabase uses TUS protocol for resumable uploads
    // The client handles the multipart upload directly
    // We just return the storage key as the upload ID
    return storageKey;
  }

  async completeMultipartUpload(uploadId: string): Promise<void> {
    // Supabase TUS protocol handles completion automatically
    logger.info('Multipart upload completed', { uploadId });
  }

  async copyFile(sourceKey: string, destinationKey: string): Promise<void> {
    try {
      const { data, error: downloadError } = await supabase.storage
        .from(process.env.SUPABASE_STORAGE_BUCKET!)
        .download(sourceKey);

      if (downloadError) {
        throw downloadError;
      }

      const { error: uploadError } = await supabase.storage
        .from(process.env.SUPABASE_STORAGE_BUCKET!)
        .upload(destinationKey, data);

      if (uploadError) {
        throw uploadError;
      }
    } catch (error) {
      logger.error('Failed to copy file', { error, sourceKey, destinationKey });
      throw error;
    }
  }
}

export const storageService = new StorageService();
