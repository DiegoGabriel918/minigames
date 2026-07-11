"use client"

import { Suspense } from "react"
import ConnectionGameInner from "./inner"

export default function ConnectionGamePage() {
  return (
    <Suspense fallback={<main className="min-h-screen flex items-center justify-center"><div className="text-white/60 text-lg">Carregando...</div></main>}>
      <ConnectionGameInner />
    </Suspense>
  )
}
