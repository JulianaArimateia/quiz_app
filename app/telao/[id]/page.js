'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'

const CORES = ['bg-blue-600', 'bg-green-600', 'bg-orange-600', 'bg-purple-600']
const LETRAS = ['A', 'B', 'C', 'D']

export default function Telaon() {
  const { id } = useParams()
  const [perguntas, setPerguntas] = useState([])
  const [indice, setIndice] = useState(0)
  const [tempo, setTempo] = useState(0)
  const [rodando, setRodando] = useState(false)
  const [encerrada, setEncerrada] = useState(false)
  const [placar, setPlacar] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [mostrarPodio, setMostrarPodio] = useState(false)

  // 1. Carregar dados iniciais
  useEffect(() => {
    if (!id || id === 'undefined') return

    async function carregarDados() {
      try {
        setCarregando(true)
        const res = await fetch(`/api/quiz/${id}`)
        const data = await res.json()

        if (data && Array.isArray(data.perguntas)) {
          setPerguntas(data.perguntas)
          setTempo(data.perguntas[0]?.tempo || 10)
          buscarPlacar()
        }
      } catch (error) {
        console.error("Erro ao carregar dados:", error)
      } finally {
        setCarregando(false)
      }
    }
    carregarDados()
  }, [id])

  // 2. Lógica do Cronômetro e sincronização de fim de tempo
  useEffect(() => {
    if (!rodando) return
    const iv = setInterval(() => {
      setTempo(t => {
        if (t <= 1) {
          clearInterval(iv)
          finalizarTempoNoServidor()
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(iv)
  }, [rodando, indice])

  // 3. Atualização automática do placar enquanto roda
  useEffect(() => {
    if (!rodando) return
    const iv = setInterval(() => buscarPlacar(), 3000)
    return () => clearInterval(iv)
  }, [rodando])

  async function buscarPlacar() {
    try {
      const res = await fetch(`/api/quiz/${id}/placar`)
      const data = await res.json()
      setPlacar(data.placar || [])
    } catch (e) { console.error("Erro placar:", e) }
  }

  // Função para avisar o servidor que o tempo acabou (para travar o celular)
  async function finalizarTempoNoServidor() {
    setRodando(false)
    setEncerrada(true)
    buscarPlacar()
    await fetch(`/api/quiz/${id}/controle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rodando: false, indice, finalizado: false })
    })
  }

  async function iniciarTimer() {
    const perguntaAtual = perguntas[indice]
    const agora = Date.now()

    try {
      const res = await fetch(`/api/quiz/${id}/controle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rodando: true,
          indice: indice,
          inicio: agora,
          finalizado: false
        })
      })

      if (res.ok) {
        setRodando(true)
        setEncerrada(false)
        setTempo(perguntaAtual.tempo)
      }
    } catch (error) {
      console.error("Falha ao iniciar no banco:", error)
    }
  }

  async function proximaPergunta() {
    const proximo = indice + 1
    if (proximo >= perguntas.length) {
      finalizarQuiz()
      return
    }

    // Reset local
    setIndice(proximo)
    setTempo(perguntas[proximo].tempo)
    setEncerrada(false)
    setPlacar([])
    
    // Inicia automaticamente no servidor para a próxima pergunta
    const agora = Date.now()
    await fetch(`/api/quiz/${id}/controle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rodando: true,
        indice: proximo,
        inicio: agora,
        finalizado: false
      })
    })
    setRodando(true)
  }

  async function finalizarQuiz() {
    await fetch(`/api/quiz/${id}/controle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        rodando: false, 
        indice: perguntas.length, 
        finalizado: true 
      })
    })
    setMostrarPodio(true)
  }

  if (carregando) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-white text-xl">Carregando quiz...</p>
    </div>
  )

  if (mostrarPodio) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-8">
        <h1 className="text-white text-5xl font-black mb-12 animate-bounce">🏆 RANKING FINAL</h1>
        <div className="flex items-end gap-4 w-full max-w-4xl h-96">
          <div className="flex-1 flex flex-col items-center">
             <span className="text-white font-bold mb-2">{placar[1]?.nome || '-'}</span>
             <div className="bg-gray-400 w-full rounded-t-2xl flex items-center justify-center" style={{ height: '60%' }}>
                <span className="text-gray-900 text-6xl font-black">2</span>
             </div>
             <span className="text-gray-400 mt-2">{placar[1]?.pontos || 0} pts</span>
          </div>
          <div className="flex-1 flex flex-col items-center">
             <span className="text-yellow-400 font-bold mb-2 text-2xl">👑 {placar[0]?.nome || '-'}</span>
             <div className="bg-yellow-500 w-full rounded-t-2xl flex items-center justify-center" style={{ height: '90%' }}>
                <span className="text-yellow-950 text-8xl font-black">1</span>
             </div>
             <span className="text-yellow-400 mt-2 font-bold">{placar[0]?.pontos || 0} pts</span>
          </div>
          <div className="flex-1 flex flex-col items-center">
             <span className="text-white font-bold mb-2">{placar[2]?.nome || '-'}</span>
             <div className="bg-orange-700 w-full rounded-t-2xl flex items-center justify-center" style={{ height: '40%' }}>
                <span className="text-orange-950 text-4xl font-black">3</span>
             </div>
             <span className="text-gray-400 mt-2">{placar[2]?.pontos || 0} pts</span>
          </div>
        </div>
        <button onClick={() => window.location.href = '/'} className="mt-12 bg-gray-800 hover:bg-gray-700 text-white px-8 py-3 rounded-full">
          Voltar ao Início
        </button>
      </div>
    )
  }

  const pergunta = perguntas[indice]
  const progresso = (tempo / (pergunta?.tempo || 10)) * 100

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col p-6 gap-6">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-gray-400 text-sm">Pergunta {indice + 1} de {perguntas.length}</p>
          <div className="w-64 bg-gray-800 rounded-full h-2 mt-1">
            <div className="bg-blue-500 h-2 rounded-full transition-all duration-1000" style={{ width: `${progresso}%` }} />
          </div>
        </div>
        <div className={`text-6xl font-bold ${tempo <= 5 ? 'text-red-400' : 'text-white'}`}>
          {tempo}
        </div>
      </div>

      <div className="bg-gray-900 rounded-2xl p-8 text-center flex-1 flex items-center justify-center">
        <p className="text-white text-3xl font-semibold">{pergunta?.texto}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {pergunta?.opcoes?.map((opcao, i) => (
          <div key={opcao.id} className={`${CORES[i]} rounded-2xl p-5 flex items-center gap-4`}>
            <span className="bg-white bg-opacity-20 rounded-xl w-10 h-10 flex items-center justify-center text-black font-bold text-lg">
              {LETRAS[i]}
            </span>
            <span className="text-white font-medium text-lg">{opcao.texto}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-3 mt-4">
        {!rodando && !encerrada && (
          <button onClick={iniciarTimer} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl p-4">
            Iniciar pergunta
          </button>
        )}
        {encerrada && indice + 1 < perguntas.length && (
          <button onClick={proximaPergunta} className="flex-1 bg-green-600 hover:bg-green-500 text-white font-semibold rounded-xl p-4">
            Próxima pergunta
          </button>
        )}
        {encerrada && indice + 1 >= perguntas.length && (
          <button onClick={finalizarQuiz} className="flex-1 bg-yellow-600 text-white font-semibold rounded-xl p-4">
            Ver Ranking Final
          </button>
        )}
      </div>
    </div>
  )
}