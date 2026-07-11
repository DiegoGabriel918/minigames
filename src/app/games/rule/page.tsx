"use client"

import { Suspense } from "react"
import RuleGameInner from "./inner"

export default function RuleGamePage() {
  return (
    <Suspense fallback={<main className="min-h-screen flex items-center justify-center"><div className="text-white/60 text-lg">Carregando...</div></main>}>
      <RuleGameInner />
    </Suspense>
  )
}
