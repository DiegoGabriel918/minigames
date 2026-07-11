"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import type { Room, GameType } from "@/lib/types"
import GameCard from "@/components/GameCard"
import ScoreBoard from "@/components/ScoreBoard"

export default function RoomPage({ params }: { params: { code: string } }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const playerId = searchParams.get("player") || ""
  const [room, setRoom] = useState<Room | null>(null)
  const [starting, setStarting] = useState<string | null>(null)

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/rooms/${params.code}`)
        if (res.ok) {
          const data = await res.json()
          setRoom(data)
          if (data.currentGame && data.gameState?.status === "playing") {
            router.push(`/games/${data.currentGame}/?room=${params.code}&player=${playerId}`)
          }
        }
      } catch {}
    }, 2000)
    return () => clearInterval(interval)
  }, [params.code, playerId, router])

  async function startGame(type: GameType) {
    setStarting(type)
    try {
      const res = await fetch(`/api/rooms/${params.code}/${type}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", playerId }),
      })
      if (res.ok) {
        router.push(`/games/${type}/?room=${params.code}&player=${playerId}`)
      }
    } finally {
      setStarting(null)
    }
  }

  if (!room) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-white/60 text-lg">Carregando sala...</div>
      </main>
    )
  }

  const me = room.players.find((p) => p.id === playerId)
  const waitingForPlayer = room.players.length < 2

  return (
    <main className="min-h-screen p-4">
      <div className="max-w-2xl mx-auto pt-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Sala {params.code}</h1>
          <p className="text-white/60">
            {me?.name} — Compartilhe o código com seu parceiro
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            {waitingForPlayer ? (
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20 text-center">
                <div className="text-4xl mb-4">⏳</div>
                <h2 className="text-xl font-bold text-white mb-2">Aguardando jogador...</h2>
                <p className="text-white/60">Compartilhe o código:</p>
                <div className="text-5xl font-mono font-black text-yellow-400 tracking-[0.3em] mt-4">
                  {params.code}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-white">Escolha um jogo</h2>
                <GameCard onSelect={startGame} disabled={!!starting} />
              </div>
            )}
          </div>

          <div>
            <ScoreBoard
              players={room.players}
              scores={room.scores}
              currentGame={room.currentGame}
            />
          </div>
        </div>
      </div>
    </main>
  )
}
