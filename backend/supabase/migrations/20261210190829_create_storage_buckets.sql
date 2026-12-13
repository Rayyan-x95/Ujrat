-- Provision the buckets required by the app. RLS policies alone do not create
-- storage buckets, so a fresh database otherwise cannot upload any files.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('branding', 'branding', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('contracts', 'contracts', false, 10485760, ARRAY['application/pdf', 'text/plain']),
  ('proposals', 'proposals', false, 10485760, ARRAY['application/pdf', 'text/plain']),
  ('invoices', 'invoices', false, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/png']),
  ('deliverables', 'deliverables', false, 10485760, ARRAY[
    'application/pdf', 'application/zip', 'application/x-zip-compressed',
    'image/jpeg', 'image/png', 'image/webp', 'text/plain', 'video/mp4', 'audio/mpeg'
  ])
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;
