"use client"

import type { Player } from "@/lib/types"

export default function ScoreBoard({
  players,
  scores,
  currentGame,
}: {
  players: Player[]
  scores: Record<string, number>
  currentGame?: string | null
}) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
      <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-3">
        Placar {currentGame && `— ${gameName(currentGame)}`}
      </h3>
      <div className="space-y-2">
        {players.map((player) => (
          <div key={player.id} className="flex justify-between items-center">
            <span className="text-white font-medium">{player.name}</span>
            <span className="text-2xl font-bold text-yellow-400">
              {scores[player.id] || 0}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function gameName(type: string): string {
  const names: Record<string, string> = {
    rule: "Regra",
    score: "Nota",
    whoami: "Quem Sou Eu?",
    mastermind: "Mestre",
    connection: "Conexão",
  }
  return names[type] || type
}
