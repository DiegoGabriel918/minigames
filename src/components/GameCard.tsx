"use client"

import type { GameType } from "@/lib/types"

const games: { type: GameType; name: string; description: string; emoji: string }[] = [
  { type: "rule", name: "Jogo da Regra", description: "Ambos criam regras, um adivinha o outro", emoji: "🎲" },
  { type: "whoami", name: "Quem Sou Eu?", description: "Ambos têm um segredo, um adivinha o outro", emoji: "🤔" },
  { type: "connection", name: "Conexão", description: "Acertem a mesma palavra ao mesmo tempo", emoji: "🔗" },
  { type: "score", name: "Jogo da Nota", description: "Adivinhe o número secreto", emoji: "🔢" },
  { type: "mastermind", name: "Mestre dos Números", description: "Descubra a sequência", emoji: "🧠" },
]

export default function GameCard({
  onSelect,
  disabled,
}: {
  onSelect: (type: GameType) => void
  disabled?: boolean
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {games.map((game) => (
        <button
          key={game.type}
          onClick={() => onSelect(game.type)}
          disabled={disabled}
          className="bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed backdrop-blur-sm border border-white/20 rounded-xl p-6 text-left transition-all hover:scale-105"
        >
          <div className="text-4xl mb-2">{game.emoji}</div>
          <h3 className="text-lg font-bold text-white">{game.name}</h3>
          <p className="text-sm text-white/60">{game.description}</p>
        </button>
      ))}
    </div>
  )
}
