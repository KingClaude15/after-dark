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
import {
  getSweetQuestionById,
  sweetQuestions,
} from "@/data/sweetQuestions";

type Mode = "pick" | "dice" | "tod" | null;
type Player = "1" | "2";
type Level = "sweet" | "advanced";
type SweetPhase = "pick" | "answering" | "judging" | null;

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
  // New fields for levels + scorecard
  level: Level;
  sweet_phase: SweetPhase;
  current_answer: string | null;
  games_played: number;
  correct_answers: number;
  ready_advanced_p1: boolean;
  ready_advanced_p2: boolean;
  game_ended: boolean;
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
  level: "sweet",
  sweet_phase: null,
  current_answer: null,
  games_played: 0,
  correct_answers: 0,
  ready_advanced_p1: false,
  ready_advanced_p2: false,
  game_ended: false,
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
  const [answerDraft, setAnswerDraft] = useState("");
  const [showScorecard, setShowScorecard] = useState(false);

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

  const mapRowToState = (row: any): GameState => ({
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
    level: (row.level as Level) || "sweet",
    sweet_phase: (row.sweet_phase as SweetPhase) || null,
    current_answer: row.current_answer || null,
    games_played: row.games_played || 0,
    correct_answers: row.correct_answers || 0,
    ready_advanced_p1: row.ready_advanced_p1 || false,
    ready_advanced_p2: row.ready_advanced_p2 || false,
    game_ended: row.game_ended || false,
  });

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

          setState(mapRowToState({ ...existing, ...updates }));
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
            level: "sweet",
            sweet_phase: null,
            current_answer: null,
            games_played: 0,
            correct_answers: 0,
            ready_advanced_p1: false,
            ready_advanced_p2: false,
            game_ended: false,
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
              setState(mapRowToState(row));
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
    async (updates: Partial<GameState> & Record<string, any>) => {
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
  const isPicker = isMyTurn; // the one whose turn it is picked the number
  const isAnswerer = session?.player !== state.current_turn;

  // ——— Sweet mode handlers ———
  const handleSweetPick = async (num: number) => {
    if (!isMyTurn || state.used_numbers.includes(num) || state.level !== "sweet") return;
    const q = getSweetQuestionById(num);
    const prompt = q ? q.text : "Question #" + num;
    await updateRoom({
      mode: "pick",
      used_numbers: [...state.used_numbers, num],
      current_prompt: prompt,
      current_prompt_id: num,
      show_prompt: true,
      sweet_phase: "answering",
      current_answer: null,
    });
  };

  const handleSubmitAnswer = async () => {
    if (!isAnswerer || !answerDraft.trim() || state.sweet_phase !== "answering") return;
    await updateRoom({
      current_answer: answerDraft.trim(),
      sweet_phase: "judging",
    });
    setAnswerDraft("");
  };

  const handleJudge = async (correct: boolean) => {
    if (!isPicker || state.sweet_phase !== "judging") return;

    const nextTurn: Player = state.current_turn === "1" ? "2" : "1";
    const updates: any = {
      current_turn: nextTurn,
      current_prompt: null,
      current_prompt_id: null,
      show_prompt: false,
      sweet_phase: null,
      current_answer: null,
      games_played: state.games_played + 1,
    };

    if (correct) {
      // Picker (current_turn) owes the answerer a kiss
      if (state.current_turn === "1") {
        updates.kisses_player1 = state.kisses_player1 + 1;
      } else {
        updates.kisses_player2 = state.kisses_player2 + 1;
      }
      updates.correct_answers = state.correct_answers + 1;
    }

    await updateRoom(updates);
  };

  // ——— Advanced mode handlers (original) ———
  const handlePickNumber = async (num: number) => {
    if (!isMyTurn || state.used_numbers.includes(num) || state.level !== "advanced") return;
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
    if (!isMyTurn || state.level !== "advanced") return;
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
    if (!isMyTurn || !state.heat || state.level !== "advanced") return;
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
    if (!session || state.level !== "advanced") return;
    const nextTurn: Player = state.current_turn === "1" ? "2" : "1";
    const updates: any = {
      current_turn: nextTurn,
      current_prompt: null,
      current_prompt_id: null,
      show_prompt: false,
      games_played: state.games_played + 1,
    };
    if (session.player === "1") updates.kisses_player1 = state.kisses_player1 + 1;
    if (session.player === "2") updates.kisses_player2 = state.kisses_player2 + 1;
    await updateRoom(updates);
    setDiceResult(null);
  };

  const handleDone = async () => {
    if (state.level !== "advanced") return;
    const nextTurn: Player = state.current_turn === "1" ? "2" : "1";
    await updateRoom({
      current_turn: nextTurn,
      current_prompt: null,
      current_prompt_id: null,
      show_prompt: false,
      games_played: state.games_played + 1,
    });
    setDiceResult(null);
  };

  const handleReshuffle = async () => {
    await updateRoom({ used_numbers: [] });
  };

  const setMode = async (mode: Mode) => {
    if (!isMyTurn || state.level !== "advanced") return;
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
    if (!isMyTurn || state.level !== "advanced") return;
    await updateRoom({ heat });
  };

  // ——— Level transition ———
  const handleReadyForAdvanced = async () => {
    if (!session) return;
    const updates: any = {};
    if (session.player === "1") updates.ready_advanced_p1 = true;
    if (session.player === "2") updates.ready_advanced_p2 = true;
    await updateRoom(updates);
  };

  const bothReady =
    state.ready_advanced_p1 && state.ready_advanced_p2;

  const unlockAdvanced = async () => {
    if (!bothReady) return;
    await updateRoom({
      level: "advanced",
      mode: "pick",
      heat: null,
      current_prompt: null,
      current_prompt_id: null,
      show_prompt: false,
      sweet_phase: null,
      current_answer: null,
      used_numbers: [],
      current_turn: "1",
    });
  };

  // ——— End game + scorecard ———
  const handleEndGame = async () => {
    if (confirm("End the game and show the scorecard?")) {
      await updateRoom({ game_ended: true });
      setShowScorecard(true);
    }
  };

  const downloadScorecard = () => {
    const p1 = state.player1_name || "Player 1";
    const p2 = state.player2_name || "Player 2";
    const date = new Date().toLocaleString();
    const content = `
═══════════════════════════════════════
         AFTER DARK · SCORECARD
═══════════════════════════════════════

Room: ${roomCode}
Date: ${date}
Level played: ${state.level === "sweet" ? "Sweet (Getting to know you)" : "After Dark (Advanced)"}

───────────────────────────────────────
Players
───────────────────────────────────────
${p1} (Player 1)
${p2} (Player 2)

───────────────────────────────────────
Results
───────────────────────────────────────
Games / rounds played : ${state.games_played}
Correct answers       : ${state.correct_answers}

Kisses owed
  ${p1} owes : ${state.kisses_player1} kiss${state.kisses_player1 === 1 ? "" : "es"}
  ${p2} owes : ${state.kisses_player2} kiss${state.kisses_player2 === 1 ? "" : "es"}

───────────────────────────────────────
Remember
───────────────────────────────────────
These kisses are real promises.
The person who owes should deliver them
when you next meet (or as you both agree).

Keep this as proof ❤️

═══════════════════════════════════════
Generated by After Dark
`.trim();

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `after-dark-scorecard-${roomCode}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const leaveRoom = async () => {
    await supabase.from("rooms").delete().eq("room_code", roomCode);
    localStorage.removeItem("afterdark_session");
    router.push("/");
  };

  if (loading || !session) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0a0014] gap-4">
        <p className="text-purple-300">Connecting to room...</p>
        {error && <p className="text-red-400 text-sm max-w-md text-center px-4">{error}</p>}
      </div>
    );
  }

  // ——— Scorecard overlay ———
  if (state.game_ended || showScorecard) {
    const p1 = state.player1_name || "Player 1";
    const p2 = state.player2_name || "Player 2";
    return (
      <main className="min-h-screen bg-gradient-to-b from-[#0a0014] via-[#1a002e] to-[#2a004a] px-4 py-12 flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className="rounded-3xl bg-white/5 border border-pink-500/30 p-8 text-center space-y-6">
            <h1 className="font-serif text-3xl text-white">Scorecard</h1>
            <p className="text-purple-300/70 text-sm">Room · {roomCode}</p>

            <div className="grid grid-cols-2 gap-4 text-left">
              <div className="p-4 rounded-2xl bg-white/5">
                <p className="text-xs text-purple-300/60 uppercase tracking-wider">Player 1</p>
                <p className="text-white font-medium mt-1">{p1}</p>
                <p className="text-pink-400 text-2xl font-semibold mt-2">
                  {state.kisses_player1}
                </p>
                <p className="text-xs text-purple-300/70">kisses owed</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/5">
                <p className="text-xs text-purple-300/60 uppercase tracking-wider">Player 2</p>
                <p className="text-white font-medium mt-1">{p2}</p>
                <p className="text-pink-400 text-2xl font-semibold mt-2">
                  {state.kisses_player2}
                </p>
                <p className="text-xs text-purple-300/70">kisses owed</p>
              </div>
            </div>

            <div className="flex justify-around text-sm text-purple-200">
              <div>
                <p className="text-2xl font-semibold text-white">{state.games_played}</p>
                <p className="text-xs text-purple-300/70">rounds</p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-white">{state.correct_answers}</p>
                <p className="text-xs text-purple-300/70">correct</p>
              </div>
            </div>

            <p className="text-sm text-purple-200/80 leading-relaxed">
              These kisses are real promises. Download this scorecard so the other person has proof.
            </p>

            <div className="flex flex-col gap-3">
              <button
                onClick={downloadScorecard}
                className="w-full py-3.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-semibold"
              >
                Download scorecard
              </button>
              <button
                onClick={leaveRoom}
                className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-purple-200 hover:bg-white/10"
              >
                Leave room
              </button>
            </div>
          </div>
        </div>
      </main>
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

        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="font-serif text-4xl text-white">
            {state.level === "sweet" ? "Sweet Start" : "After Dark"}
          </h1>
          <p className="text-purple-300/70 text-sm mt-1">
            {state.level === "sweet"
              ? "Gentle questions to get to know each other"
              : "Live: you both see the same game at the same time."}
          </p>
          {state.level === "sweet" && (
            <span className="inline-block mt-2 px-3 py-0.5 rounded-full bg-pink-500/20 text-pink-300 text-xs">
              Beginner level
            </span>
          )}
          {state.level === "advanced" && (
            <span className="inline-block mt-2 px-3 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300 text-xs">
              Advanced · After Dark
            </span>
          )}
        </div>

        {/* Room info */}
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

        {/* Turn + kisses */}
        <div className="mb-6">
          <p className={"text-lg font-medium " + (isMyTurn ? "text-yellow-400" : "text-purple-300")}>
            {isMyTurn ? "Your turn" : "Player " + state.current_turn + "'s turn"}
          </p>
          <p className="text-sm text-purple-300/70 mt-1">
            Kisses owed: you (
            {session.player === "1" ? state.kisses_player1 : state.kisses_player2}) · partner (
            {session.player === "1" ? state.kisses_player2 : state.kisses_player1})
            {state.games_played > 0 && (
              <span className="ml-2">· {state.games_played} rounds</span>
            )}
          </p>
        </div>

        {/* ——— SWEET LEVEL UI ——— */}
        {state.level === "sweet" && (
          <>
            {/* Answering phase */}
            {state.show_prompt && state.sweet_phase === "answering" && (
              <div className="mb-8 p-6 rounded-2xl bg-white/5 border border-pink-500/30">
                <p className="text-xs uppercase tracking-wider text-pink-400 mb-3 text-center">
                  Question #{state.current_prompt_id}
                </p>
                <p className="text-xl md:text-2xl text-white leading-relaxed font-medium text-center mb-6">
                  {state.current_prompt}
                </p>

                {isAnswerer ? (
                  <div className="space-y-4">
                    <p className="text-sm text-purple-300/80 text-center">
                      Your turn to answer. Be honest and kind.
                    </p>
                    <textarea
                      value={answerDraft}
                      onChange={(e) => setAnswerDraft(e.target.value)}
                      placeholder="Type your answer here…"
                      rows={3}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:border-pink-500/50 resize-none"
                    />
                    <button
                      onClick={handleSubmitAnswer}
                      disabled={!answerDraft.trim()}
                      className="w-full py-3 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-semibold disabled:opacity-40"
                    >
                      Submit answer
                    </button>
                  </div>
                ) : (
                  <p className="text-center text-purple-300/70 text-sm">
                    Waiting for the other person to answer…
                  </p>
                )}
              </div>
            )}

            {/* Judging phase */}
            {state.show_prompt && state.sweet_phase === "judging" && (
              <div className="mb-8 p-6 rounded-2xl bg-white/5 border border-pink-500/30">
                <p className="text-xs uppercase tracking-wider text-pink-400 mb-3 text-center">
                  Question #{state.current_prompt_id}
                </p>
                <p className="text-xl md:text-2xl text-white leading-relaxed font-medium text-center mb-4">
                  {state.current_prompt}
                </p>
                <div className="p-4 rounded-xl bg-white/5 mb-6">
                  <p className="text-xs text-purple-300/60 mb-1">Their answer</p>
                  <p className="text-lg text-white">{state.current_answer}</p>
                </div>

                {isPicker ? (
                  <div className="space-y-3">
                    <p className="text-sm text-purple-200 text-center">
                      Was this answer correct / honest from your point of view?
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => handleJudge(true)}
                        className="py-3.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-semibold"
                      >
                        Correct → I owe a kiss
                      </button>
                      <button
                        onClick={() => handleJudge(false)}
                        className="py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/10"
                      >
                        Not quite
                      </button>
                    </div>
                    <p className="text-xs text-purple-300/50 text-center">
                      If you mark Correct, you (the one who picked) owe the answerer a kiss.
                    </p>
                  </div>
                ) : (
                  <p className="text-center text-purple-300/70 text-sm">
                    Waiting for the other person to judge…
                  </p>
                )}
              </div>
            )}

            {/* Number grid for sweet */}
            {!state.show_prompt && (
              <div>
                <p className="text-sm text-purple-300/70 mb-4 text-center">
                  Pick a number. The other person answers. You decide if it is correct.
                  Correct = you owe them a kiss.
                </p>
                <div className="grid grid-cols-10 gap-1.5 sm:gap-2">
                  {Array.from({ length: sweetQuestions.length }, (_, i) => i + 1).map((n) => {
                    const used = state.used_numbers.includes(n);
                    return (
                      <button
                        key={n}
                        disabled={!isMyTurn || used}
                        onClick={() => handleSweetPick(n)}
                        className={
                          "aspect-square rounded-lg text-xs sm:text-sm font-medium transition-all " +
                          (used
                            ? "bg-white/5 text-white/20"
                            : "bg-gradient-to-br from-pink-400 to-pink-500 text-white hover:from-pink-300 hover:to-pink-400 active:scale-95")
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
                    Reshuffle numbers
                  </button>
                </div>
              </div>
            )}

            {/* Unlock Advanced */}
            <div className="mt-10 p-5 rounded-2xl bg-white/5 border border-yellow-500/20">
              <p className="text-sm text-purple-200 mb-3 text-center">
                Feeling ready for more fun and deeper content?
              </p>
              <p className="text-xs text-purple-300/60 mb-4 text-center">
                Both of you must agree. The current game becomes the Advanced version with hotter questions.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-center">
                {!((session.player === "1" && state.ready_advanced_p1) ||
                  (session.player === "2" && state.ready_advanced_p2)) ? (
                  <button
                    onClick={handleReadyForAdvanced}
                    className="px-5 py-2.5 rounded-xl bg-yellow-500/20 border border-yellow-500/40 text-yellow-200 hover:bg-yellow-500/30 text-sm font-medium"
                  >
                    Yes, I want more fun
                  </button>
                ) : (
                  <span className="text-sm text-yellow-300/80">You are ready ✓</span>
                )}
                <span className="text-xs text-purple-300/50">
                  P1: {state.ready_advanced_p1 ? "✓" : "…"} · P2: {state.ready_advanced_p2 ? "✓" : "…"}
                </span>
              </div>
              {bothReady && (
                <button
                  onClick={unlockAdvanced}
                  className="mt-4 w-full py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-black font-semibold"
                >
                  Unlock After Dark (Advanced)
                </button>
              )}
            </div>
          </>
        )}

        {/* ——— ADVANCED LEVEL UI (original) ——— */}
        {state.level === "advanced" && (
          <>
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
          </>
        )}

        {/* End game */}
        <div className="mt-10 text-center">
          <button
            onClick={handleEndGame}
            className="px-6 py-2.5 rounded-xl bg-white/5 border border-white/10 text-purple-300/80 hover:bg-white/10 text-sm"
          >
            End game & show scorecard
          </button>
        </div>

        {/* House rules */}
        <div className="mt-8 pt-6 border-t border-white/5">
          <p className="text-xs text-purple-300/50 leading-relaxed text-center max-w-lg mx-auto">
            House rules: 21+ only. Pass anytime. In Sweet mode, a correct answer means the picker owes a kiss.
            Say &quot;red&quot; and everything stops, no questions asked. Respect limits. No screenshots or sharing without consent.
          </p>
        </div>
      </div>
    </main>
  );
}
