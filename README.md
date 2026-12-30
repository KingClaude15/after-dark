# After Dark

Private live game for two. 21+ only.

A modern recreation of the original After Dark experience with your full question set.

## Features

- Shared room with private code
- Player 1 / Player 2
- Three modes: **Pick a number** (1–140), **Roll dice**, **Truth or Dare**
- Four heat levels: Flirty → Spicy → Nasty → Explicit
- Your original 400 questions (unchanged)
- Kisses owed counter when someone passes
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

## Connecting Supabase (recommended for real multi-device play)

Right now the game works great when both of you are on the **same device** or when you refresh after the other person acts (localStorage).

For true live sync across two phones:

1. Create a free project at [supabase.com](https://supabase.com)
2. Create a table named `rooms` with these columns:

```sql
create table rooms (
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
  last_updated timestamptz default now()
);

-- Enable realtime
alter publication supabase_realtime add table rooms;
```

3. In Vercel → Project Settings → Environment Variables add:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

4. The client is already prepared in `src/lib/supabase.ts`.  
   I can upgrade the room page to full realtime when you’re ready — just ask.

## How to play

1. One of you creates a long private room code and chooses Player 1
2. The other joins with the exact same code and chooses Player 2
3. Take turns picking numbers, rolling dice, or doing Truth/Dare
4. Pass costs a kiss owed when you meet
5. Say “red” and everything stops

## Questions

All 400 of your original questions are included exactly as written, sorted into the four heat levels.

Enjoy the night.
