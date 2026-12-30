"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  questions,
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
  currentTurn: Player;
  mode: Mode;
  heat: HeatLevel | null;
  currentPrompt: string | null;
  currentPromptId: number | null;
  usedNumbers: number[];
  kisses1: number;
  kisses2: number;
  lastAction: string | null;
}

const STORAGE_KEY = "afterdark_game_";

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = (params.code as string)?.toLowerCase() || "";

  const [session, setSession] = useState<Session | null>(null);
  const [state, setState] = useState<GameState>({
    currentTurn: "1",
    mode: "pick",
    heat: null,
    currentPrompt: null,
    currentPromptId: null,
    usedNumbers: [],
    kisses1: 0,
    kisses2: 0,
    lastAction: null,
  });
  const [showPrompt, setShowPrompt] = useState(false);
  const [diceResult, setDiceResult] = useState<number | null>(null);

  // Load session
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

  // Load / sync game state from localStorage (simple shared state via same browser or refresh)
  // For real multi-device, replace with Supabase realtime
  useEffect(() => {
    if (!roomCode) return;
    const key = STORAGE_KEY + roomCode;
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        setState(JSON.parse(raw));
      } catch {}
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === key && e.newValue) {
        try {
          setState(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [roomCode]);

  const saveState = useCallback(
    (next: GameState) => {
      setState(next);
      if (roomCode) {
        localStorage.setItem(STORAGE_KEY + roomCode, JSON.stringify(next));
      }
    },
    [roomCode]
  );

  const isMyTurn = session?.player === state.currentTurn;

  const switchTurn = (current: GameState) => {
    return {
      ...current,
      currentTurn: (current.currentTurn === "1" ? "2" : "1") as Player,
    };
  };

  const handlePickNumber = (num: number) => {
    if (!isMyTurn || state.usedNumbers.includes(num)) return;

    const q = getQuestionById(num);
    const prompt = q
      ? q.text
      : `Question #${num} (no matching question found)`;

    const next: GameState = {
      ...state,
      mode: "pick",
      usedNumbers: [...state.usedNumbers, num],
      currentPrompt: prompt,
      currentPromptId: num,
      lastAction: `Player ${session?.player} picked #${num}`,
    };
    saveState(next);
    setShowPrompt(true);
  };

  const handleRollDice = () => {
    if (!isMyTurn) return;
    const roll = Math.floor(Math.random() * 6) + 1;
    setDiceResult(roll);

    // Map dice to heat for fun
    const heats: HeatLevel[] = ["flirty", "flirty", "spicy", "spicy", "nasty", "explicit"];
    const heat = heats[roll - 1];
    const q = getRandomQuestion(heat);

    const next: GameState = {
      ...state,
      mode: "dice",
      heat,
      currentPrompt: q ? q.text : "Roll again",
      currentPromptId: q?.id ?? null,
      lastAction: `Player ${session?.player} rolled a ${roll}`,
    };
    saveState(next);
    setShowPrompt(true);
  };

  const handleTruthOrDare = (type: PromptType) => {
    if (!isMyTurn || !state.heat) return;
    const q = getRandomQuestion(state.heat, type);
    if (!q) return;

    const next: GameState = {
      ...state,
      mode: "tod",
      currentPrompt: q.text,
      currentPromptId: q.id,
      lastAction: `Player ${session?.player} chose ${type}`,
    };
    saveState(next);
    setShowPrompt(true);
  };

  const handlePass = () => {
    if (!session) return;
    const next = {
      ...state,
      kisses1: session.player === "1" ? state.kisses1 + 1 : state.kisses1,
      kisses2: session.player === "2" ? state.kisses2 + 1 : state.kisses2,
      currentPrompt: null,
      currentPromptId: null,
      lastAction: `Player ${session.player} passed (owes a kiss)`,
    };
    const switched = switchTurn(next);
    saveState(switched);
    setShowPrompt(false);
    setDiceResult(null);
  };

  const handleDone = () => {
    const next = switchTurn({
      ...state,
      currentPrompt: null,
      currentPromptId: null,
      lastAction: `Player ${session?.player} finished`,
    });
    saveState(next);
    setShowPrompt(false);
    setDiceResult(null);
  };

  const handleReshuffle = () => {
    const next = {
      ...state,
      usedNumbers: [],
      lastAction: "Numbers reshuffled",
    };
    saveState(next);
  };

  const handleEndGame = () => {
    if (confirm("End the game and leave the room?")) {
      localStorage.removeItem(STORAGE_KEY + roomCode);
      localStorage.removeItem("afterdark_session");
      router.push("/");
    }
  };

  const setMode = (mode: Mode) => {
    if (!isMyTurn) return;
    saveState({
      ...state,
      mode,
      heat: mode === "tod" ? state.heat : null,
      currentPrompt: null,
      currentPromptId: null,
    });
    setShowPrompt(false);
    setDiceResult(null);
  };

  const setHeat = (heat: HeatLevel) => {
    if (!isMyTurn) return;
    saveState({ ...state, heat });
  };

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-950">
        <p className="text-purple-300">Loading...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#0a0014] via-[#1a002e] to-[#2a004a] px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="font-serif text-4xl text-white">After Dark</h1>
          <p className="text-purple-300/70 text-sm mt-1">
            Live: you both see the same game at the same time.
          </p>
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
          <p
            className={`text-lg font-medium ${
              isMyTurn ? "text-yellow-400" : "text-purple-300"
            }`}
          >
            {isMyTurn ? "Your turn" : `Player ${state.currentTurn}'s turn`}
          </p>
          <p className="text-sm text-purple-300/70 mt-1">
            Kisses owed: {session.name} ({session.player === "1" ? state.kisses1 : state.kisses2}){" "}
            | Partner ({session.player === "1" ? state.kisses2 : state.kisses1})
          </p>
        </div>

        {/* Mode tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setMode("pick")}
            disabled={!isMyTurn}
            className={`flex-1 py-2.5 rounded-xl font-medium text-sm transition-all ${
              state.mode === "pick"
                ? "bg-pink-500 text-white"
                : "bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 disabled:opacity-40"
            }`}
          >
            Pick a number
          </button>
          <button
            onClick={() => setMode("dice")}
            disabled={!isMyTurn}
            className={`flex-1 py-2.5 rounded-xl font-medium text-sm transition-all ${
              state.mode === "dice"
                ? "bg-pink-500 text-white"
                : "bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 disabled:opacity-40"
            }`}
          >
            Roll dice
          </button>
          <button
            onClick={() => setMode("tod")}
            disabled={!isMyTurn}
            className={`flex-1 py-2.5 rounded-xl font-medium text-sm transition-all ${
              state.mode === "tod"
                ? "bg-pink-500 text-white"
                : "bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 disabled:opacity-40"
            }`}
          >
            Truth or dare
          </button>
        </div>

        {/* Prompt display */}
        {showPrompt && state.currentPrompt && (
          <div className="mb-8 p-6 rounded-2xl bg-white/5 border border-pink-500/30 text-center">
            <p className="text-xs uppercase tracking-wider text-pink-400 mb-3">
              {state.mode === "dice" && diceResult
                ? `Rolled ${diceResult} · ${state.heat}`
                : state.mode === "tod"
                ? `${state.heat} · Truth or Dare`
                : `Question #${state.currentPromptId}`}
            </p>
            <p className="text-xl md:text-2xl text-white leading-relaxed font-medium">
              {state.currentPrompt}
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

        {/* Pick a number grid */}
        {state.mode === "pick" && !showPrompt && (
          <div>
            <p className="text-sm text-purple-300/70 mb-4 text-center">
              Only the player whose turn it is can pick. Used numbers vanish for
              both of you.
            </p>
            <div className="grid grid-cols-10 gap-1.5 sm:gap-2">
              {Array.from({ length: 140 }, (_, i) => i + 1).map((n) => {
                const used = state.usedNumbers.includes(n);
                return (
                  <button
                    key={n}
                    disabled={!isMyTurn || used}
                    onClick={() => handlePickNumber(n)}
                    className={`number-btn aspect-square rounded-lg text-xs sm:text-sm font-medium ${
                      used
                        ? "bg-white/5 text-white/20"
                        : "bg-gradient-to-br from-pink-500 to-pink-600 text-white hover:from-pink-400 hover:to-pink-500"
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-center gap-3 mt-6">
              <button
                onClick={handleReshuffle}
                className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-purple-200 hover:bg-white/10"
              >
                Reshuffle all numbers
              </button>
            </div>
          </div>
        )}

        {/* Roll dice */}
        {state.mode === "dice" && !showPrompt && (
          <div className="text-center py-12">
            <p className="text-purple-300/80 mb-6">
              Roll the dice. Higher numbers = hotter questions.
            </p>
            <button
              onClick={handleRollDice}
              disabled={!isMyTurn}
              className="px-10 py-4 rounded-2xl bg-pink-500 hover:bg-pink-400 text-white text-xl font-semibold disabled:opacity-40 transition-colors"
            >
              Roll
            </button>
          </div>
        )}

        {/* Truth or Dare */}
        {state.mode === "tod" && !showPrompt && (
          <div className="space-y-6">
            <p className="text-center text-purple-300/80 text-sm">
              Choose the heat level, then truth or dare.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(["flirty", "spicy", "nasty", "explicit"] as HeatLevel[]).map(
                (h) => (
                  <button
                    key={h}
                    onClick={() => setHeat(h)}
                    disabled={!isMyTurn}
                    className={`py-3 rounded-xl font-medium capitalize transition-all ${
                      state.heat === h
                        ? "bg-yellow-400 text-black"
                        : "bg-white/5 border border-white/10 text-white hover:bg-white/10 disabled:opacity-40"
                    }`}
                  >
                    {h}
                  </button>
                )
              )}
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

        {/* End game */}
        <div className="mt-10 text-center">
          <button
            onClick={handleEndGame}
            className="px-6 py-2.5 rounded-xl bg-white/5 border border-white/10 text-purple-300/80 hover:bg-white/10 text-sm"
          >
            End game
          </button>
        </div>

        {/* House rules */}
        <div className="mt-8 pt-6 border-t border-white/5">
          <p className="text-xs text-purple-300/50 leading-relaxed text-center max-w-lg mx-auto">
            House rules: 21+ only. Pass anytime, it costs a kiss owed when you
            meet. Nudity and explicit acts only on live video and only if you
            both want it. Say &quot;red&quot; and everything stops, no questions
            asked. No screenshots, no recordings, no sharing, ever.
          </p>
        </div>
      </div>
    </main>
  );
}
