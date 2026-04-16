// app/page.js
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const router = useRouter()
  const [pin, setPin] = useState('')
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function entrar() {
    if (!pin || !nome) {
      setErro('Preencha o PIN e seu nome')
      return
    }

    setCarregando(true)
    setErro('')

    const res = await fetch('/api/quiz/entrar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin, nome })
    })

    const data = await res.json()

    if (!res.ok) {
      setErro(data.erro || 'PIN inválido')
      setCarregando(false)
      return
    }

    localStorage.setItem('participanteId', data.participanteId)
    localStorage.setItem('quizId', data.quizId)
    localStorage.setItem('nomeJogador', nome)

    router.push('/jogar')
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-2xl p-8 w-full max-w-sm flex flex-col gap-4">
        <h1 className="text-white text-2xl font-semibold text-center">
          Quiz Interativo
        </h1>
        <p className="text-gray-400 text-sm text-center">
          Digite o PIN da sala para entrar
        </p>

        <input
          type="text"
          placeholder="PIN da sala"
          maxLength={6}
          value={pin}
          onChange={e => setPin(e.target.value)}
          className="bg-gray-800 text-white text-center text-2xl tracking-widest rounded-xl p-4 outline-none focus:ring-2 focus:ring-blue-500"
        />

        <input
          type="text"
          placeholder="Seu nome"
          value={nome}
          onChange={e => setNome(e.target.value)}
          className="bg-gray-800 text-white rounded-xl p-4 outline-none focus:ring-2 focus:ring-blue-500"
        />

        {erro && (
          <p className="text-red-400 text-sm text-center">{erro}</p>
        )}

        <button
          onClick={entrar}
          disabled={carregando}
          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold rounded-xl p-4 transition-colors"
        >
          {carregando ? 'Entrando...' : 'Entrar na sala'}
        </button>
      </div>
    </div>
  )
}