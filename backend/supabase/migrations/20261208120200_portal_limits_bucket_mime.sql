-- Portal input caps + storage bucket MIME/size limits.
--
-- Portal RPCs stored client-supplied signature images, screenshot URLs,
-- and notes with no length bound. Add NOT VALID checks (enforced for new
-- writes without scanning legacy rows). Bucket MIME lists move the UI
-- allowlists server-side so direct-to-storage uploads cannot bypass them.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'contract_signatures_image_size' AND conrelid = 'public.contract_signatures'::regclass) THEN
    ALTER TABLE public.contract_signatures
      ADD CONSTRAINT contract_signatures_image_size
      CHECK (signature_image IS NULL OR char_length(signature_image) <= 524288) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_attempts_notes_size' AND conrelid = 'public.payment_attempts'::regclass) THEN
    ALTER TABLE public.payment_attempts
      ADD CONSTRAINT payment_attempts_notes_size
      CHECK (notes IS NULL OR char_length(notes) <= 1000) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_attempts_screenshot_url_size' AND conrelid = 'public.payment_attempts'::regclass) THEN
    ALTER TABLE public.payment_attempts
      ADD CONSTRAINT payment_attempts_screenshot_url_size
      CHECK (screenshot_url IS NULL OR char_length(screenshot_url) <= 2048) NOT VALID;
  END IF;
END $$;

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['application/pdf','application/zip','application/x-zip-compressed','image/jpeg','image/png','image/webp','text/plain','video/mp4','audio/mpeg'],
    file_size_limit = 10485760
WHERE id = 'deliverables';

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['application/pdf','image/jpeg','image/png'],
    file_size_limit = 10485760
WHERE id = 'invoices';

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['application/pdf','text/plain'],
    file_size_limit = 10485760
WHERE id IN ('contracts', 'proposals');

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/gif'],
    file_size_limit = 10485760
WHERE id = 'avatars';

UPDATE storage.buckets
SET file_size_limit = 10485760
WHERE id = 'branding';
