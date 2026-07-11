"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import type { Room, ConnectionGame } from "@/lib/types"
import ScoreBoard from "@/components/ScoreBoard"

export default function ConnectionGameInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const roomCode = searchParams.get("room") || ""
  const playerId = searchParams.get("player") || ""
  const [room, setRoom] = useState<Room | null>(null)
  const [word, setWord] = useState("")

  const fetchRoom = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${roomCode}`)
      if (res.ok) {
        const data = await res.json()
        setRoom(data)
      }
    } catch {}
  }, [roomCode])

  useEffect(() => {
    const interval = setInterval(fetchRoom, 1500)
    return () => clearInterval(interval)
  }, [fetchRoom])

  if (!room || !room.gameState) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-white/60 text-lg">Carregando jogo...</div>
      </main>
    )
  }

  const gs = room.gameState
  const data = gs.data as ConnectionGame
  const otherPlayer = room.players.find((p) => p.id !== playerId)
  const otherName = otherPlayer?.name || "Oponente"
  const iSubmitted = !!data.submissions[playerId]
  const bothSubmitted = Object.keys(data.submissions).length >= 2
  const lastRound = data.rounds.length > 0 ? data.rounds[data.rounds.length - 1] : null

  async function submitWord() {
    if (!word.trim() || iSubmitted) return
    await fetch(`/api/rooms/${roomCode}/connection`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "submit_word", word: word.trim(), playerId }),
    })
    setWord("")
    fetchRoom()
  }

  async function backToLobby() {
    await fetch(`/api/rooms/${roomCode}`, { method: "PATCH" })
    router.push(`/room/${roomCode}?player=${playerId}`)
  }

  return (
    <main className="min-h-screen p-4">
      <div className="max-w-2xl mx-auto pt-8">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={backToLobby}
            className="text-white/60 hover:text-white text-sm"
          >
            Voltar
          </button>
          <h1 className="text-2xl font-bold text-white">Jogo da Conexão</h1>
          <div className="w-16" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 flex justify-between items-center">
              <span className="text-white/60">Rodada</span>
              <span className="text-white font-bold text-lg">
                {data.currentRound + (data.phase === "finished" ? 0 : 1)}/{data.maxRounds}
              </span>
            </div>

            {data.phase === "playing" && (
              <>
                {/* Last round result */}
                {lastRound && (
                  <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10 space-y-3">
                    <h3 className="text-sm font-semibold text-white/60">Última rodada</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white/5 rounded-lg p-3 text-center">
                        <p className="text-xs text-white/40 mb-1">{room.players[0]?.name}</p>
                        <p className="text-white font-bold text-lg">&quot;{lastRound.player0Word}&quot;</p>
                      </div>
                      <div className="bg-white/5 rounded-lg p-3 text-center">
                        <p className="text-xs text-white/40 mb-1">{room.players[1]?.name}</p>
                        <p className="text-white font-bold text-lg">&quot;{lastRound.player1Word}&quot;</p>
                      </div>
                    </div>
                    {lastRound.player0Word.toLowerCase() === lastRound.player1Word.toLowerCase() ? (
                      <p className="text-center text-green-400 font-bold">Conectaram! 🎯</p>
                    ) : (
                      <p className="text-center text-red-400 text-sm">Não combinaram...</p>
                    )}
                  </div>
                )}

                {/* Submit area */}
                {!iSubmitted ? (
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 space-y-4">
                    <h2 className="text-lg font-bold text-white">Envie sua palavra</h2>
                    <p className="text-sm text-white/60">
                      Pense em uma palavra que possa coincidir com a de {otherName}
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={word}
                        onChange={(e) => setWord(e.target.value)}
                        placeholder="Digite uma palavra..."
                        className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white text-lg placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        onKeyDown={(e) => e.key === "Enter" && submitWord()}
                      />
                      <button
                        onClick={submitWord}
                        disabled={!word.trim()}
                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold px-6 py-3 rounded-lg transition-colors"
                      >
                        Enviar
                      </button>
                    </div>
                  </div>
                ) : !bothSubmitted ? (
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20 text-center">
                    <div className="text-4xl mb-4">⏳</div>
                    <h2 className="text-lg font-bold text-white">
                      Palavra enviada! Aguardando {otherName}...
                    </h2>
                    <p className="text-sm text-white/60 mt-2">
                      Sua palavra foi registrada. O resultado aparecerá quando ambos enviarem.
                    </p>
                  </div>
                ) : null}
              </>
            )}

            {data.phase === "finished" && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 text-center space-y-4">
                <div className="text-4xl">{data.matched ? "🎯" : "😐"}</div>
                <h2 className="text-xl font-bold text-white">Jogo Terminado!</h2>
                {data.matched ? (
                  <p className="text-green-400 font-bold">
                    Conectaram em {data.rounds.length} rodada(s)! +{Math.max(1, 10 - data.rounds.length)} pontos cada
                  </p>
                ) : (
                  <p className="text-white/60">
                    Não conseguiram conectar em {data.maxRounds} rodadas...
                  </p>
                )}

                <div className="space-y-2">
                  {data.rounds.map((r, i) => (
                    <div
                      key={i}
                      className={`flex items-center justify-between text-sm p-2 rounded ${
                        r.player0Word.toLowerCase() === r.player1Word.toLowerCase()
                          ? "bg-green-500/20"
                          : "bg-white/5"
                      }`}
                    >
                      <span className="text-white/40">#{i + 1}</span>
                      <span className="text-white/80">&quot;{r.player0Word}&quot;</span>
                      <span className="text-white/40">vs</span>
                      <span className="text-white/80">&quot;{r.player1Word}&quot;</span>
                      <span>
                        {r.player0Word.toLowerCase() === r.player1Word.toLowerCase() ? "✓" : "✗"}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={backToLobby}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
                >
                  Voltar ao Lobby
                </button>
              </div>
            )}
          </div>

          <div>
            <ScoreBoard
              players={room.players}
              scores={room.scores}
              currentGame="connection"
            />
          </div>
        </div>
      </div>
    </main>
  )
}
