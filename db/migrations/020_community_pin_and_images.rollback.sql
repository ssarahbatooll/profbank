begin;

drop index if exists public.pb_posts_pinned_created;

alter table public.pb_posts
  drop column if exists image_path;

alter table public.pb_posts
  drop column if exists pinned;

commit;
