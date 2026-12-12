# LINEUP, Phase 1
1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. Copy `.env.example` to `.env.local`; add the project URL and publishable key.
3. `npm install && npm run dev`
To make yourself admin: `update profiles set is_admin=true where id='<your user id>';`
Database changes after schema.sql (photo likes, comments, posts, storage) are in the Supabase migration social_photos_posts.
