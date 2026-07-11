"use client"

import { Suspense } from "react"
import ScoreGameInner from "./inner"

export default function ScoreGamePage() {
  return (
    <Suspense fallback={<main className="min-h-screen flex items-center justify-center"><div className="text-white/60 text-lg">Carregando...</div></main>}>
      <ScoreGameInner />
    </Suspense>
  )
}
