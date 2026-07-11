"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export default function Home() {
  const router = useRouter()
  const [playerName, setPlayerName] = useState("")
  const [joinCode, setJoinCode] = useState("")
  const [mode, setMode] = useState<"idle" | "create" | "join">("idle")
  const [loading, setLoading] = useState(false)

  const playerId = useState(() => crypto.randomUUID())[0]

  async function createRoom() {
    if (!playerName.trim()) return
    setLoading(true)
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName: playerName.trim(), playerId }),
      })
      const data = await res.json()
      if (res.ok) {
        router.push(`/room/${data.code}?player=${playerId}`)
      }
    } finally {
      setLoading(false)
    }
  }

  async function joinRoom() {
    if (!playerName.trim() || !joinCode.trim()) return
    setLoading(true)
    try {
      const res = await fetch(`/api/rooms/${joinCode.trim()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName: playerName.trim(), playerId }),
      })
      if (res.ok) {
        router.push(`/room/${joinCode.trim()}?player=${playerId}`)
      } else {
        alert("Sala não encontrada ou cheia!")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-black text-white mb-2">Minigames</h1>
          <p className="text-white/60">Jogue com quem você ama</p>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20 space-y-4">
          <div>
            <label className="block text-sm text-white/60 mb-1">Seu nome</label>
            <input
              type="text"
              value={playerName}
              onChange={(e) => {
                setPlayerName(e.target.value)
                setMode("idle")
              }}
              placeholder="Digite seu nome"
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {mode === "idle" && (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setMode("create")}
                disabled={!playerName.trim()}
                className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors"
              >
                Criar Sala
              </button>
              <button
                onClick={() => setMode("join")}
                disabled={!playerName.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors"
              >
                Entrar
              </button>
            </div>
          )}

          {mode === "create" && (
            <button
              onClick={createRoom}
              disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg transition-colors"
            >
              {loading ? "Criando..." : "Criar Sala"}
            </button>
          )}

          {mode === "join" && (
            <div className="space-y-3">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="Código da sala (4 dígitos)"
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white text-center text-2xl tracking-[0.5em] placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500"
                maxLength={4}
              />
              <button
                onClick={joinRoom}
                disabled={loading || joinCode.length !== 4}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-colors"
              >
                {loading ? "Entrando..." : "Entrar na Sala"}
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
