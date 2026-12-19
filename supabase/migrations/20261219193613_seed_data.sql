-- Seed data: IB subjects and goals from JARVIS_SPEC.md Section 5.
-- Uses a function so it runs once per user (called after first login).
-- For now, we also insert directly for the first user who signs up.

create or replace function public.seed_user_data(uid uuid)
returns void as $$
declare
  g_id uuid;
begin
  -- Only seed if user has no subjects yet
  if exists (select 1 from public.subjects where user_id = uid) then
    return;
  end if;

  -- 6 IB Subjects
  insert into public.subjects (user_id, name, level) values
    (uid, 'English A', 'HL'),
    (uid, 'Economics', 'HL'),
    (uid, 'Chemistry', 'HL'),
    (uid, 'Physics', 'SL'),
    (uid, 'Math: Analysis & Approaches', 'SL'),
    (uid, 'French B', 'SL');

  -- 16 Goals with milestones
  -- 1. IB 45
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'IB 45', 'Predicted 7 in all six; A in TOK and EE; zero late IAs', 'M5', 1)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Predicted 7 in all six subjects', 1),
    (g_id, uid, 'A in TOK essay + exhibition', 2),
    (g_id, uid, 'A in Extended Essay', 3),
    (g_id, uid, 'Zero late IAs', 4);

  -- 2. SAT 1550+
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'SAT 1550+', 'Target score for top university applications', 'M4/M6', 2)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Take diagnostic test', 1),
    (g_id, uid, 'Weekly practice tests', 2),
    (g_id, uid, 'Register for official test date', 3);

  -- 3. YC Start-up Job
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Work at a YC-backed start-up', 'Get real start-up experience', 'M7', 3)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'List 30 YC companies hiring', 1),
    (g_id, uid, 'Send 15 cold emails', 2),
    (g_id, uid, 'Land 1 role', 3);

  -- 4. Python/ML
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Proficient in Python/ML', 'Build ML skills for projects and career', 'M4/M8', 4)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Complete course plan', 1),
    (g_id, uid, 'Build 3 ML projects', 2),
    (g_id, uid, 'Enter a Kaggle competition', 3);

  -- 5. 5+ Tech Projects
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Build 5+ technical projects', 'Portfolio for university and career', 'M8', 5)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Ship ~1 project every 2 months', 1),
    (g_id, uid, 'Each has a working demo', 2);

  -- 6. TEDx Talk
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Give a TED(x) talk', 'Public speaking + thought leadership', 'M7', 6)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Find TEDx/TEDxYouth events', 1),
    (g_id, uid, 'Apply to speak', 2),
    (g_id, uid, 'Write and rehearse talk', 3),
    (g_id, uid, 'Deliver talk', 4);

  -- 7. Mentor (Ravi)
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Ask Ravi to be your mentor', 'Guidance from an experienced person', 'M9', 7)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Draft the ask', 1),
    (g_id, uid, 'Send the message', 2),
    (g_id, uid, 'First meeting', 3);

  -- 8. Get Fit
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Get fit', 'Health and energy for everything else', 'M4', 8)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Create training plan', 1),
    (g_id, uid, 'Build weekly workout streak', 2);

  -- 9. Revenue Website
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Vibe-coded website with active users & revenue', 'Build something people use and pay for', 'M8', 9)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Pick idea', 1),
    (g_id, uid, 'Ship MVP', 2),
    (g_id, uid, 'Get first 10 users', 3),
    (g_id, uid, 'First dollar of revenue', 4);

  -- 10. Tech/Business Internship
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Land one tech/business internship', 'Real-world experience', 'M7', 10)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Build pipeline of 20 companies', 1),
    (g_id, uid, 'Submit applications', 2),
    (g_id, uid, 'Get an offer', 3);

  -- 11. DECA Glass
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Win DECA Glass', 'Business competition achievement', 'M7', 11)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Choose event', 1),
    (g_id, uid, 'Practice cases', 2),
    (g_id, uid, 'Compete at Regionals', 3),
    (g_id, uid, 'Advance to Provincials', 4);

  -- 12. School Website Council
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'School website initiative → school-wide council', 'Leadership + impact', 'M8/M9', 12)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Write proposal', 1),
    (g_id, uid, 'Get admin approval', 2),
    (g_id, uid, 'Recruit members', 3),
    (g_id, uid, 'Ship first project', 4);

  -- 13. Hackathon + Case Comp
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Annual school hackathon + case comp → TDSB-wide', 'Create events that scale', 'M8/M7', 13)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Write proposal', 1),
    (g_id, uid, 'Find sponsors', 2),
    (g_id, uid, 'Run first event', 3),
    (g_id, uid, 'Pitch TDSB-wide expansion', 4);

  -- 14. IB Study App
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'IB study app (AI teaches, quizzes, voice)', 'Could be a JARVIS module or standalone', 'M8', 14)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Design concept', 1),
    (g_id, uid, 'Build MVP (possibly inside JARVIS)', 2);

  -- 15. Life Planner (this project!)
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, 'Life planner for Mac + phone', 'This is JARVIS itself', null, 15)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Phase 1: Foundation', 1),
    (g_id, uid, 'Phase 2: Tasks + Planner', 2),
    (g_id, uid, 'Phase 3: Agent core', 3),
    (g_id, uid, 'Phase 6: Voice', 4),
    (g_id, uid, 'Phase 7: Android', 5),
    (g_id, uid, 'Phase 11: Polish', 6);

  -- 16. 1st Place Hackathon
  insert into public.goals (user_id, title, why, module, sort_order)
    values (uid, '1st place at a large hackathon', 'Prove skills in competition', 'M7/M8', 16)
    returning id into g_id;
  insert into public.milestones (goal_id, user_id, title, sort_order) values
    (g_id, uid, 'Pick 3 hackathons to enter', 1),
    (g_id, uid, 'Form a team', 2),
    (g_id, uid, 'Win one', 3);

  -- Starter habits
  insert into public.habits (user_id, name, frequency) values
    (uid, 'Workout', 'daily'),
    (uid, 'SAT Practice', 'daily'),
    (uid, 'Coding', 'daily'),
    (uid, 'Reading', 'daily'),
    (uid, 'Sleep Target', 'daily'),
    (uid, 'IB Review', 'daily');
end;
$$ language plpgsql security definer;

-- Auto-seed when a new user is created
create or replace function public.auto_seed_new_user()
returns trigger as $$
begin
  perform public.seed_user_data(new.id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_profile_created
  after insert on public.profiles
  for each row execute function public.auto_seed_new_user();
