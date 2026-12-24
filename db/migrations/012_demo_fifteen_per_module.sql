-- Single signed-in demo: 15 questions per module (not guest 3 + pool 35).

begin;

update public.pb_platform_settings
set value = value
  - 'guestQuestionCount'
  - 'poolSize'
  || jsonb_build_object('questionsPerModule', 15)
where key = 'demo';

commit;