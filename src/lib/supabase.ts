import { createClient } from "@supabase/supabase-js";

// Replace these with your Supabase project credentials
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type RoomState = {
  room_code: string;
  player1_name: string | null;
  player2_name: string | null;
  current_turn: "player1" | "player2";
  mode: "pick" | "dice" | "tod" | null;
  heat: "flirty" | "spicy" | "nasty" | "explicit" | null;
  current_prompt: string | null;
  current_prompt_id: number | null;
  used_numbers: number[];
  kisses_player1: number;
  kisses_player2: number;
  last_updated: string;
};
