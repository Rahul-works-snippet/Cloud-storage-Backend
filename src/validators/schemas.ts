import { z } from 'zod';

// Auth schemas
export const registerSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

// Folder schemas
export const createFolderSchema = z.object({
  name: z.string().min(1, 'Folder name is required').max(255),
  parentId: z.string().uuid().optional().nullable(),
});

export const updateFolderSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  parentId: z.string().uuid().optional().nullable(),
});

// File schemas
export const fileUploadInitSchema = z.object({
  name: z.string().min(1, 'File name is required').max(255),
  mimeType: z.string().min(1),
  sizeBytes: z.number().positive(),
  folderId: z.string().uuid().optional().nullable(),
});

export const fileUploadCompleteSchema = z.object({
  fileId: z.string().uuid(),
  parts: z.array(
    z.object({
      partNumber: z.number(),
      etag: z.string(),
    })
  ),
});

export const updateFileSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  folderId: z.string().uuid().optional().nullable(),
});

// Share schemas
export const createShareSchema = z.object({
  resourceType: z.enum(['file', 'folder']),
  resourceId: z.string().uuid(),
  granteeUserId: z.string().uuid(),
  role: z.enum(['viewer', 'editor']),
});

// Link share schemas
export const createLinkShareSchema = z.object({
  resourceType: z.enum(['file', 'folder']),
  resourceId: z.string().uuid(),
  expiresAt: z.string().datetime().optional().nullable(),
  password: z.string().min(4).optional().nullable(),
});

// Star schemas
export const createStarSchema = z.object({
  resourceType: z.enum(['file', 'folder']),
  resourceId: z.string().uuid(),
});

// Search schema
export const searchSchema = z.object({
  q: z.string().optional(),
  type: z.enum(['file', 'folder']).optional(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

// Trash restore schema
export const restoreTrashSchema = z.object({
  resourceType: z.enum(['file', 'folder']),
  resourceId: z.string().uuid(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateFolderInput = z.infer<typeof createFolderSchema>;
export type UpdateFolderInput = z.infer<typeof updateFolderSchema>;
export type FileUploadInitInput = z.infer<typeof fileUploadInitSchema>;
export type FileUploadCompleteInput = z.infer<typeof fileUploadCompleteSchema>;
export type UpdateFileInput = z.infer<typeof updateFileSchema>;
export type CreateShareInput = z.infer<typeof createShareSchema>;
export type CreateLinkShareInput = z.infer<typeof createLinkShareSchema>;
export type CreateStarInput = z.infer<typeof createStarSchema>;
export type SearchInput = z.infer<typeof searchSchema>;
export type RestoreTrashInput = z.infer<typeof restoreTrashSchema>;
