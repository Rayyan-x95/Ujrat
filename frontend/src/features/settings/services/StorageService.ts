import { supabase } from '@/shared/lib/supabaseClient';
import type { Result } from '@/shared/types';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

const ALLOWED_MIME_TYPES: Record<string, string[]> = {
  avatars: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  // F12: SVG removed — SVG can embed scripts and is a stored-XSS/phishing
  // vector when served inline from signed URLs.
  branding: ['image/jpeg', 'image/png', 'image/webp'],
  contracts: ['application/pdf', 'text/plain'],
  proposals: ['application/pdf', 'text/plain'],
  invoices: ['application/pdf', 'image/jpeg', 'image/png'],
  deliverables: [
    'application/pdf',
    'application/zip',
    'application/x-zip-compressed',
    'image/jpeg',
    'image/png',
    'image/webp',
    'text/plain',
    'video/mp4',
    'audio/mpeg',
  ],
};

export class StorageService {
  static validateFile(
    bucket: 'avatars' | 'contracts' | 'proposals' | 'invoices' | 'deliverables' | 'branding',
    file: File
  ): { valid: boolean; error?: string } {
    if (!file) {
      return { valid: false, error: 'No file provided' };
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return { valid: false, error: `File size exceeds the 10 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB)` };
    }

    const allowed = ALLOWED_MIME_TYPES[bucket];
    // An empty/missing MIME type must not bypass the allowlist.
    if (allowed && !allowed.includes(file.type)) {
      return { valid: false, error: `File type '${file.type}' is not allowed for '${bucket}'. Allowed types: ${allowed.join(', ')}` };
    }

    return { valid: true };
  }

  static async uploadFile(
    workspaceId: string,
    bucket: 'avatars' | 'contracts' | 'proposals' | 'invoices' | 'deliverables' | 'branding',
    filePath: string,
    file: File
  ): Promise<Result<{ path: string; downloadUrl: string }>> {
    try {
      const validation = this.validateFile(bucket, file);
      if (!validation.valid) {
        return { success: false, error: new Error(validation.error) };
      }

      // Structure the path securely by prepending workspace ID to restrict unauthorized crossover access
      const securePath = `${workspaceId}/${filePath}`;
      
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(securePath, file, {
          cacheControl: '3600',
          upsert: true,
        });

      if (error) return { success: false, error: new Error(error.message) };

      let downloadUrl: string;
      if (bucket === 'avatars' || bucket === 'branding') {
        downloadUrl = this.publicUrl(bucket, data.path) ?? '';
        if (!downloadUrl) return { success: false, error: new Error('Could not resolve public file URL') };
      } else {
        const { data: signedUrlData, error: signedUrlError } = await supabase.storage
          .from(bucket)
          .createSignedUrl(securePath, 60 * 60);

        if (signedUrlError) return { success: false, error: new Error(signedUrlError.message) };
        downloadUrl = signedUrlData.signedUrl;
      }

      // Track file uploads in metadata database table (best-effort audit record)
      const { error: metaError } = await supabase.from('file_uploads').insert({
        workspace_id: workspaceId,
        name: file.name,
        storage_path: securePath,
        bucket,
        size: file.size,
        mime_type: file.type,
      });
      if (metaError) {
        console.warn('[StorageService] file_uploads metadata insert failed:', metaError.message);
      }

      return {
        success: true,
        data: {
          path: data.path,
          downloadUrl,
        },
      };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  /** Public URL for objects in the public buckets (avatars/branding).
   *  Accepts a stored path or an already-absolute URL. */
  static publicUrl(
    bucket: 'avatars' | 'branding',
    filePath: string | null | undefined,
  ): string | undefined {
    if (!filePath) return undefined;
    if (/^https?:\/\//i.test(filePath)) return filePath;
    return supabase.storage.from(bucket).getPublicUrl(filePath).data.publicUrl;
  }

  static async deleteFile(
    bucket: 'avatars' | 'contracts' | 'proposals' | 'invoices' | 'deliverables' | 'branding',
    filePath: string
  ): Promise<Result<void>> {
    try {
      const { error } = await supabase.storage.from(bucket).remove([filePath]);
      if (error) return { success: false, error: new Error(error.message) };
      return { success: true, data: undefined };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }
}

