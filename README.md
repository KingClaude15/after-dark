# After Dark

Private live game for two. 21+ only.

Start with **Sweet Start** (gentle, romantic, getting-to-know-you questions).  
When both of you are ready, unlock the original **After Dark** advanced mode.

## Features

- Shared room with private code
- Player 1 / Player 2
- **Two levels**
  - **Sweet Start** (default) — 95 soft, fun, romantic & real-life questions
  - **After Dark** (advanced) — original heat levels + Truth/Dare + dice
- Sweet gameplay: pick a number → partner answers → you judge correct/wrong  
  → answering costs nothing; passing means you owe a kiss
- Scorecard at the end (rounds played, kisses owed) — downloadable as proof
- Both players must agree before unlocking advanced content
- Kisses owed counter
- Clear house rules + safe word (“red”)

## Quick start (local)

```bash
cd after-dark
npm install
npm run dev
```

Open http://localhost:3000

## Deploy to Vercel (free)

1. Push this folder to a GitHub repo
2. Go to [vercel.com](https://vercel.com) → New Project → Import the repo
3. Deploy (no extra config needed)

Your site will be live at `https://your-project.vercel.app`

## Connecting Supabase (required for multi-device)

1. Create a free project at [supabase.com](https://supabase.com)
2. Create / update the `rooms` table:

```sql
create table if not exists rooms (
  room_code text primary key,
  player1_name text,
  player2_name text,
  current_turn text default '1',
  mode text,
  heat text,
  current_prompt text,
  current_prompt_id int,
  used_numbers int[] default '{}',
  kisses_player1 int default 0,
  kisses_player2 int default 0,
  show_prompt boolean default false,
  last_updated timestamptz default now(),
  -- New columns for Sweet + scorecard
  level text default 'sweet',
  sweet_phase text,
  current_answer text,
  games_played int default 0,
  correct_answers int default 0,
  ready_advanced_p1 boolean default false,
  ready_advanced_p2 boolean default false,
  game_ended boolean default false
);

-- If the table already exists, run these:
alter table rooms add column if not exists level text default 'sweet';
alter table rooms add column if not exists sweet_phase text;
alter table rooms add column if not exists current_answer text;
alter table rooms add column if not exists games_played int default 0;
alter table rooms add column if not exists correct_answers int default 0;
alter table rooms add column if not exists ready_advanced_p1 boolean default false;
alter table rooms add column if not exists ready_advanced_p2 boolean default false;
alter table rooms add column if not exists game_ended boolean default false;
alter table rooms add column if not exists show_prompt boolean default false;

-- Enable realtime
alter publication supabase_realtime add table rooms;
```

3. In Vercel → Project Settings → Environment Variables add:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## How to play (Sweet Start)

1. Both of you enter the same private room code
2. One is Player 1, the other Player 2
3. On your turn, pick a number (1–95)
4. The other person answers the question
5. You decide if the answer is correct / honest
   - Correct or not quite → no kiss
   - Pass instead of answering → **you owe them a kiss**
6. When you both feel ready, each of you taps “Yes, I want more fun”
7. Unlock **After Dark** for the original hotter content

## End of game

Tap **End game & show scorecard**.  
You will see rounds played and kisses owed by each person.  
Download the scorecard as a text file so the other person has proof of the promises.

## Questions

- **Sweet Start**: 95 original romantic / real-life / personality / mild questions
- **After Dark**: your original 400 questions across Flirty → Spicy → Nasty → Explicit

Enjoy the night.
