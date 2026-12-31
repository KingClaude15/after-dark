"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState("");
  const [name, setName] = useState("");
  const [player, setPlayer] = useState<"1" | "2" | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");

  const handleEnter = () => {
    setError("");
    if (roomCode.trim().length < 4) {
      setError("Room code needs at least 4 letters or numbers.");
      return;
    }
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!player) {
      setError("Choose Player 1 or Player 2.");
      return;
    }
    if (!agreed) {
      setError("You must confirm you are both 21+ and will respect limits.");
      return;
    }

    // Store local session
    const session = {
      roomCode: roomCode.trim().toLowerCase(),
      name: name.trim(),
      player,
    };
    localStorage.setItem("afterdark_session", JSON.stringify(session));

    router.push(`/room/${encodeURIComponent(roomCode.trim().toLowerCase())}`);
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-b from-[#0a0014] via-[#1a002e] to-[#2a004a]">
      <div className="w-full max-w-md text-center space-y-8">
        <div>
          <h1 className="font-serif text-5xl md:text-6xl text-white tracking-wide">
            After Dark
          </h1>
          <p className="mt-3 text-purple-300/80 text-sm md:text-base">
            Start sweet. Go deeper when you&apos;re both ready.
          </p>
        </div>

        <div className="space-y-5 text-left">
          <div>
            <label className="block text-sm text-purple-200/70 mb-1.5">
              Room code (same for both of you)
            </label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              placeholder="pick something only you two know"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:border-pink-500/50 focus:ring-1 focus:ring-pink-500/30"
            />
          </div>

          <div>
            <label className="block text-sm text-purple-200/70 mb-1.5">
              Your name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:border-pink-500/50 focus:ring-1 focus:ring-pink-500/30"
            />
          </div>

          <div>
            <label className="block text-sm text-purple-200/70 mb-2">
              Which player are you?
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPlayer("1")}
                className={`py-3 rounded-xl font-medium transition-all ${
                  player === "1"
                    ? "bg-yellow-400 text-black"
                    : "bg-white/5 border border-white/15 text-white hover:bg-white/10"
                }`}
              >
                Player 1
              </button>
              <button
                type="button"
                onClick={() => setPlayer("2")}
                className={`py-3 rounded-xl font-medium transition-all ${
                  player === "2"
                    ? "bg-yellow-400 text-black"
                    : "bg-white/5 border border-white/15 text-white hover:bg-white/10"
                }`}
              >
                Player 2
              </button>
            </div>
          </div>

          <label className="flex items-start gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 w-4 h-4 rounded border-white/30 bg-white/5 text-pink-500 focus:ring-pink-500"
            />
            <span className="text-sm text-purple-200/80 group-hover:text-purple-100">
              We are both 21 or older, we both want to play, and we will respect
              each other&apos;s limits.
            </span>
          </label>

          {error && (
            <p className="text-sm text-red-400 text-center">{error}</p>
          )}

          <button
            onClick={handleEnter}
            className="w-full py-3.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-semibold text-lg transition-colors"
          >
            Enter room
          </button>
        </div>

        <p className="text-xs text-purple-300/50 leading-relaxed max-w-sm mx-auto">
          One of you is Player 1 and the other is Player 2. Use the same room
          code. Use a long, private code: anyone who guesses it can see the
          game.
        </p>
      </div>
    </main>
  );
}
