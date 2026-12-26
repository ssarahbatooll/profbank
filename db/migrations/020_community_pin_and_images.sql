-- Community threads can be pinned, and the community admin can attach a picture.

begin;

alter table public.pb_posts
  add column if not exists pinned boolean not null default false;

alter table public.pb_posts
  add column if not exists image_path text;

create index if not exists pb_posts_pinned_created
  on public.pb_posts (pinned desc, created desc);

commit;
