// app/fim/page.js
'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function Fim() {
  const router = useRouter()
  const [nome, setNome] = useState('')
  const [pontos, setPontos] = useState(0)
  const [placar, setPlacar] = useState([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    const nomeJogador = localStorage.getItem('nomeJogador') || 'Jogador'
    const quizId = localStorage.getItem('quizId')
    const participanteId = localStorage.getItem('participanteId')
    setNome(nomeJogador)

    fetch(`/api/quiz/${quizId}/placar`)
      .then(r => r.json())
      .then(data => {
        setPlacar(data.placar || [])
        const eu = data.placar?.find(p => p.id === participanteId)
        if (eu) setPontos(eu.pontos)
        setCarregando(false)
      })
  }, [])

  const minhaPosicao = placar.findIndex(
    p => p.id === (typeof window !== 'undefined' ? localStorage.getItem('participanteId') : '')
  ) + 1

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-2xl p-8 w-full max-w-sm flex flex-col gap-4 text-center">
        <div className="text-5xl">🎉</div>
        <h1 className="text-white text-2xl font-semibold">
          Parabéns, {nome}!
        </h1>

        <div className="bg-gray-800 rounded-xl p-4 flex flex-col gap-1">
          <p className="text-gray-400 text-sm">Sua pontuação</p>
          <p className="text-blue-400 text-4xl font-bold">{pontos} pts</p>
          {minhaPosicao > 0 && (
            <p className="text-gray-400 text-sm">#{minhaPosicao} no placar</p>
          )}
        </div>

        {!carregando && placar.length > 0 && (
          <div className="flex flex-col gap-2 text-left">
            <p className="text-white font-medium text-sm">Placar final</p>
            {placar.slice(0, 5).map((p, i) => (
              <div key={p.id} className="flex items-center gap-3 bg-gray-800 rounded-xl p-3">
                <span className="text-gray-400 text-sm w-6">#{i + 1}</span>
                <span className="text-white flex-1 text-sm">{p.nome}</span>
                <span className="text-blue-400 font-semibold text-sm">{p.pontos} pts</span>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => router.push('/')}
          className="bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl p-4 transition-colors"
        >
          Jogar novamente
        </button>
      </div>
    </div>
  )
}