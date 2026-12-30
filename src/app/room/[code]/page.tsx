"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  getRandomQuestion,
  getQuestionById,
  type HeatLevel,
  type PromptType,
} from "@/data/questions";

type Mode = "pick" | "dice" | "tod" | null;
type Player = "1" | "2";

interface Session {
  roomCode: string;
  name: string;
  player: Player;
}

interface GameState {
  current_turn: Player;
  mode: Mode;
  heat: HeatLevel | null;
  current_prompt: string | null;
  current_prompt_id: number | null;
  used_numbers: number[];
  kisses_player1: number;
  kisses_player2: number;
  show_prompt: boolean;
  player1_name: string | null;
  player2_name: string | null;
}

const defaultState: GameState = {
  current_turn: "1",
  mode: "pick",
  heat: null,
  current_prompt: null,
  current_prompt_id: null,
  used_numbers: [],
  kisses_player1: 0,
  kisses_player2: 0,
  show_prompt: false,
  player1_name: null,
  player2_name: null,
};

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = (params.code as string)?.toLowerCase() || "";

  const [session, setSession] = useState<Session | null>(null);
  const [state, setState] = useState<GameState>(defaultState);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [diceResult, setDiceResult] = useState<number | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("afterdark_session");
    if (!raw) {
      router.push("/");
      return;
    }
    try {
      const s = JSON.parse(raw) as Session;
      if (s.roomCode !== roomCode) {
        router.push("/");
        return;
      }
      setSession(s);
    } catch {
      router.push("/");
    }
  }, [roomCode, router]);

  useEffect(() => {
    if (!session || !roomCode) return;

    let channel: any;

    const init = async () => {
      try {
        setError(null);

        const { data: existing, error: fetchError } = await supabase
          .from("rooms")
          .select("*")
          .eq("room_code", roomCode)
          .maybeSingle();

        if (fetchError) {
          console.error("Fetch error:", fetchError);
          setError("Database error: " + fetchError.message);
          setLoading(false);
          return;
        }

        if (existing) {
          const updates: any = {};
          if (session.player === "1") updates.player1_name = session.name;
          if (session.player === "2") updates.player2_name = session.name;

          if (Object.keys(updates).length > 0) {
            await supabase.from("rooms").update(updates).eq("room_code", roomCode);
          }

          setState({
            current_turn: (existing.current_turn === "2" ? "2" : "1") as Player,
            mode: (existing.mode as Mode) || "pick",
            heat: existing.heat as HeatLevel | null,
            current_prompt: existing.current_prompt,
            current_prompt_id: existing.current_prompt_id,
            used_numbers: existing.used_numbers || [],
            kisses_player1: existing.kisses_player1 || 0,
            kisses_player2: existing.kisses_player2 || 0,
            show_prompt: existing.show_prompt || false,
            player1_name: existing.player1_name,
            player2_name: existing.player2_name,
          });
        } else {
          const newRoom = {
            room_code: roomCode,
            player1_name: session.player === "1" ? session.name : null,
            player2_name: session.player === "2" ? session.name : null,
            current_turn: "1",
            mode: "pick",
            used_numbers: [],
            kisses_player1: 0,
            kisses_player2: 0,
            show_prompt: false,
          };

          const { error: insertError } = await supabase.from("rooms").insert(newRoom);

          if (insertError) {
            console.error("Insert error:", insertError);
            setError("Could not create room: " + insertError.message);
            setLoading(false);
            return;
          }

          setState({
            ...defaultState,
            player1_name: newRoom.player1_name,
            player2_name: newRoom.player2_name,
          });
        }

        setLoading(false);

        channel = supabase
          .channel("room:" + roomCode)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "rooms",
              filter: "room_code=eq." + roomCode,
            },
            (payload) => {
              const row = payload.new as any;
              if (!row) return;
              setState({
                current_turn: (row.current_turn === "2" ? "2" : "1") as Player,
                mode: (row.mode as Mode) || "pick",
                heat: row.heat as HeatLevel | null,
                current_prompt: row.current_prompt,
                current_prompt_id: row.current_prompt_id,
                used_numbers: row.used_numbers || [],
                kisses_player1: row.kisses_player1 || 0,
                kisses_player2: row.kisses_player2 || 0,
                show_prompt: row.show_prompt || false,
                player1_name: row.player1_name,
                player2_name: row.player2_name,
              });
            }
          )
          .subscribe((status) => {
            console.log("Realtime status:", status);
          });
      } catch (err: any) {
        console.error("Init error:", err);
        setError(err.message || "Failed to connect to room");
        setLoading(false);
      }
    };

    init();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [session, roomCode]);

  const updateRoom = useCallback(
    async (updates: Partial<GameState>) => {
      if (!roomCode) return;
      const { error } = await supabase
        .from("rooms")
        .update({ ...updates, last_updated: new Date().toISOString() })
        .eq("room_code", roomCode);
      if (error) {
        console.error("Update room error:", error);
        setError("Update failed: " + error.message);
      }
    },
    [roomCode]
  );

  const isMyTurn = session?.player === state.current_turn;

  const handlePickNumber = async (num: number) => {
    if (!isMyTurn || state.used_numbers.includes(num)) return;
    const q = getQuestionById(num);
    const prompt = q ? q.text : "Question #" + num;
    await updateRoom({
      mode: "pick",
      used_numbers: [...state.used_numbers, num],
      current_prompt: prompt,
      current_prompt_id: num,
      show_prompt: true,
    });
  };

  const handleRollDice = async () => {
    if (!isMyTurn) return;
    const roll = Math.floor(Math.random() * 6) + 1;
    setDiceResult(roll);
    const heats: HeatLevel[] = ["flirty", "flirty", "spicy", "spicy", "nasty", "explicit"];
    const heat = heats[roll - 1];
    const q = getRandomQuestion(heat);
    await updateRoom({
      mode: "dice",
      heat,
      current_prompt: q ? q.text : "Roll again",
      current_prompt_id: q?.id ?? null,
      show_prompt: true,
    });
  };

  const handleTruthOrDare = async (type: PromptType) => {
    if (!isMyTurn || !state.heat) return;
    const q = getRandomQuestion(state.heat, type);
    if (!q) return;
    await updateRoom({
      mode: "tod",
      current_prompt: q.text,
      current_prompt_id: q.id,
      show_prompt: true,
    });
  };

  const handlePass = async () => {
    if (!session) return;
    const nextTurn: Player = state.current_turn === "1" ? "2" : "1";
    const updates: any = {
      current_turn: nextTurn,
      current_prompt: null,
      current_prompt_id: null,
      show_prompt: false,
    };
    if (session.player === "1") updates.kisses_player1 = state.kisses_player1 + 1;
    if (session.player === "2") updates.kisses_player2 = state.kisses_player2 + 1;
    await updateRoom(updates);
    setDiceResult(null);
  };

  const handleDone = async () => {
    const nextTurn: Player = state.current_turn === "1" ? "2" : "1";
    await updateRoom({
      current_turn: nextTurn,
      current_prompt: null,
      current_prompt_id: null,
      show_prompt: false,
    });
    setDiceResult(null);
  };

  const handleReshuffle = async () => {
    await updateRoom({ used_numbers: [] });
  };

  const handleEndGame = async () => {
    if (confirm("End the game and leave the room?")) {
      await supabase.from("rooms").delete().eq("room_code", roomCode);
      localStorage.removeItem("afterdark_session");
      router.push("/");
    }
  };

  const setMode = async (mode: Mode) => {
    if (!isMyTurn) return;
    await updateRoom({
      mode,
      heat: mode === "tod" ? state.heat : null,
      current_prompt: null,
      current_prompt_id: null,
      show_prompt: false,
    });
    setDiceResult(null);
  };

  const setHeat = async (heat: HeatLevel) => {
    if (!isMyTurn) return;
    await updateRoom({ heat });
  };

  if (loading || !session) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0a0014] gap-4">
        <p className="text-purple-300">Connecting to room...</p>
        {error && <p className="text-red-400 text-sm max-w-md text-center px-4">{error}</p>}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#0a0014] via-[#1a002e] to-[#2a004a] px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 text-sm text-center">
            {error}
          </div>
        )}

        <div className="text-center mb-6">
          <h1 className="font-serif text-4xl text-white">After Dark</h1>
          <p className="text-purple-300/70 text-sm mt-1">
            Live: you both see the same game at the same time.
          </p>
        </div>

        <div className="flex items-center justify-between mb-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-400"></span>
            <span className="text-purple-200">
              Room: <span className="font-medium text-white">{roomCode}</span>
            </span>
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              alert("Invite link copied!");
            }}
            className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-purple-200 hover:bg-white/10 text-xs"
          >
            Copy invite link
          </button>
        </div>

        <div className="mb-6">
          <p className={"text-lg font-medium " + (isMyTurn ? "text-yellow-400" : "text-purple-300")}>
            {isMyTurn ? "Your turn" : "Player " + state.current_turn + "'s turn"}
          </p>
          <p className="text-sm text-purple-300/70 mt-1">
            Kisses owed: {session.name} (
            {session.player === "1" ? state.kisses_player1 : state.kisses_player2}) | Partner (
            {session.player === "1" ? state.kisses_player2 : state.kisses_player1})
          </p>
        </div>

        <div className="flex gap-2 mb-6">
          {(["pick", "dice", "tod"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              disabled={!isMyTurn}
              className={
                "flex-1 py-2.5 rounded-xl font-medium text-sm transition-all " +
                (state.mode === m
                  ? "bg-pink-500 text-white"
                  : "bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 disabled:opacity-40")
              }
            >
              {m === "pick" ? "Pick a number" : m === "dice" ? "Roll dice" : "Truth or dare"}
            </button>
          ))}
        </div>

        {state.show_prompt && state.current_prompt && (
          <div className="mb-8 p-6 rounded-2xl bg-white/5 border border-pink-500/30 text-center">
            <p className="text-xs uppercase tracking-wider text-pink-400 mb-3">
              {state.mode === "dice" && diceResult
                ? "Rolled " + diceResult + " · " + state.heat
                : state.mode === "tod"
                ? state.heat + " · Truth or Dare"
                : "Question #" + state.current_prompt_id}
            </p>
            <p className="text-xl md:text-2xl text-white leading-relaxed font-medium">
              {state.current_prompt}
            </p>
            <div className="flex gap-3 mt-6 justify-center">
              <button
                onClick={handleDone}
                className="px-6 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-medium"
              >
                Done, next player
              </button>
              <button
                onClick={handlePass}
                className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white/90 border border-white/10"
              >
                Pass (owe a kiss)
              </button>
            </div>
          </div>
        )}

        {state.mode === "pick" && !state.show_prompt && (
          <div>
            <p className="text-sm text-purple-300/70 mb-4 text-center">
              Only the player whose turn it is can pick. Used numbers vanish for both of you.
            </p>
            <div className="grid grid-cols-10 gap-1.5 sm:gap-2">
              {Array.from({ length: 140 }, (_, i) => i + 1).map((n) => {
                const used = state.used_numbers.includes(n);
                return (
                  <button
                    key={n}
                    disabled={!isMyTurn || used}
                    onClick={() => handlePickNumber(n)}
                    className={
                      "aspect-square rounded-lg text-xs sm:text-sm font-medium transition-all " +
                      (used
                        ? "bg-white/5 text-white/20"
                        : "bg-gradient-to-br from-pink-500 to-pink-600 text-white hover:from-pink-400 hover:to-pink-500 active:scale-95")
                    }
                  >
                    {n}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-center mt-6">
              <button
                onClick={handleReshuffle}
                className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-purple-200 hover:bg-white/10"
              >
                Reshuffle all numbers
              </button>
            </div>
          </div>
        )}

        {state.mode === "dice" && !state.show_prompt && (
          <div className="text-center py-12">
            <p className="text-purple-300/80 mb-6">
              Roll the dice. Higher numbers = hotter questions.
            </p>
            <button
              onClick={handleRollDice}
              disabled={!isMyTurn}
              className="px-10 py-4 rounded-2xl bg-pink-500 hover:bg-pink-400 text-white text-xl font-semibold disabled:opacity-40"
            >
              Roll
            </button>
          </div>
        )}

        {state.mode === "tod" && !state.show_prompt && (
          <div className="space-y-6">
            <p className="text-center text-purple-300/80 text-sm">
              Choose the heat level, then truth or dare.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(["flirty", "spicy", "nasty", "explicit"] as HeatLevel[]).map((h) => (
                <button
                  key={h}
                  onClick={() => setHeat(h)}
                  disabled={!isMyTurn}
                  className={
                    "py-3 rounded-xl font-medium capitalize transition-all " +
                    (state.heat === h
                      ? "bg-yellow-400 text-black"
                      : "bg-white/5 border border-white/10 text-white hover:bg-white/10 disabled:opacity-40")
                  }
                >
                  {h}
                </button>
              ))}
            </div>
            {state.heat && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleTruthOrDare("truth")}
                  disabled={!isMyTurn}
                  className="py-3.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-semibold disabled:opacity-40"
                >
                  Truth
                </button>
                <button
                  onClick={() => handleTruthOrDare("dare")}
                  disabled={!isMyTurn}
                  className="py-3.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-semibold disabled:opacity-40"
                >
                  Dare
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-10 text-center">
          <button
            onClick={handleEndGame}
            className="px-6 py-2.5 rounded-xl bg-white/5 border border-white/10 text-purple-300/80 hover:bg-white/10 text-sm"
          >
            End game
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-white/5">
          <p className="text-xs text-purple-300/50 leading-relaxed text-center max-w-lg mx-auto">
            House rules: 21+ only. Pass anytime, it costs a kiss owed when you meet.
            Nudity and explicit acts only on live video and only if you both want it.
            Say "red" and everything stops, no questions asked. No screenshots, no
            recordings, no sharing, ever.
          </p>
        </div>
      </div>
    </main>
  );
}
