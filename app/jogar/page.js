'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

const CORES = ['bg-blue-600', 'bg-green-600', 'bg-orange-600', 'bg-purple-600']
const LETRAS = ['A', 'B', 'C', 'D']

export default function Jogar() {
  const router = useRouter()
  
  // Estados de Dados
  const [pergunta, setPergunta] = useState(null)
  const [perguntas, setPerguntas] = useState([])
  const [indice, setIndice] = useState(0)
  const [id, setId] = useState(null) // ID do Quiz
  
  // Estados de Controle de Jogo
  const [quizStatus, setQuizStatus] = useState({ emAndamento: false, indice: 0 });
  const [tela, setTela] = useState('espera'); // 'espera' ou 'jogo'
  
  // Estados de Resposta
  const [selecionada, setSelecionada] = useState(null)
  const [resultado, setResultado] = useState(null)
  const [tempo, setTempo] = useState(20)
  const [carregando, setCarregando] = useState(true)

  // 1. Carregamento Inicial: Busca o ID do localStorage e as perguntas
  useEffect(() => {
    const quizId = localStorage.getItem('quizId')
    if (!quizId) { 
      router.push('/')
      return 
    }
    setId(quizId)

    fetch(`/api/quiz/${quizId}`)
      .then(r => r.json())
      .then(data => {
        if (data.perguntas) {
          setPerguntas(data.perguntas)
          setPergunta(data.perguntas[0])
          setTempo(data.perguntas[0].tempo)
        }
        setCarregando(false)
      })
      .catch(() => setCarregando(false))
  }, [])

  // 2. Monitoramento de Status (Polling): Verifica se o admin iniciou o jogo
  useEffect(() => {
    if (!id) return;

    const intervalo = setInterval(async () => {
      try {
        const res = await fetch(`/api/quiz/${id}/controle`); // Usando a rota de controle que você já tem
        const data = await res.json();
        const estado = data.estado || {};
        
        setQuizStatus({
          emAndamento: estado.rodando,
          indice: estado.indice
        });

        // Se o admin mudou a pergunta no telão, o jogador muda aqui também
        if (estado.indice !== indice) {
            setIndice(estado.indice);
            setPergunta(perguntas[estado.indice]);
            setSelecionada(null);
            setResultado(null);
        }
      } catch (err) {
        console.error("Erro ao buscar status:", err);
      }
    }, 2000);

    return () => clearInterval(intervalo);
  }, [id, indice, perguntas]);

  // 3. Troca de Tela: Controla se mostra "Aguarde" ou as "Perguntas"
  useEffect(() => {
    if (quizStatus.emAndamento) {
      setTela('jogo');
    } else {
      setTela('espera');
    }
  }, [quizStatus.emAndamento]);

  // 4. Timer regressivo (Visual para o jogador)
  useEffect(() => {
    if (tela !== 'jogo' || !pergunta || selecionada) return
    const iv = setInterval(() => {
      setTempo(t => (t <= 1 ? 0 : t - 1))
    }, 1000)
    return () => clearInterval(iv)
  }, [tela, pergunta, selecionada])

  async function responder(opcao) {
    if (selecionada || tempo <= 0) return
    setSelecionada(opcao.id)

    const participanteId = localStorage.getItem('participanteId')
    const tempoUsado = pergunta.tempo - tempo

    const res = await fetch('/api/quiz/responder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        participanteId,
        perguntaId: pergunta.id,
        opcaoId: opcao.id,
        tempoResposta: tempoUsado
      })
    })

    const data = await res.json()
    setResultado(data)
  }

  // Renderização de Carregamento
  if (carregando) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">
        <p className="text-xl">Carregando quiz...</p>
      </div>
    )
  }

  // TELA 1: SALA DE ESPERA (Quando o admin não deu "Iniciar")
  if (tela === 'espera') {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="animate-pulse mb-6">
          <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center mx-auto">
            <span className="text-white text-4xl">⏳</span>
          </div>
        </div>
        <h1 className="text-white text-2xl font-bold mb-2">Prepare-se!</h1>
        <p className="text-gray-400">O organizador iniciará a pergunta em breve...</p>
      </div>
    )
  }

  // TELA 2: O JOGO (Quando o admin inicia o timer)
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col p-4 gap-4">
      {/* Header do Jogo */}
      <div className="flex justify-between items-center">
        <span className="text-gray-400 text-sm">Pergunta {indice + 1} de {perguntas.length}</span>
        <span className={`text-lg font-semibold ${tempo <= 5 ? 'text-red-400' : 'text-white'}`}>{tempo}s</span>
      </div>

      <div className="w-full bg-gray-800 rounded-full h-2">
        <div 
          className="bg-blue-500 h-2 rounded-full transition-all duration-1000" 
          style={{ width: `${(tempo / (pergunta?.tempo || 20)) * 100}%` }}
        />
      </div>

      {/* Pergunta */}
      <div className="bg-gray-900 rounded-2xl p-6 text-center min-h-[120px] flex items-center justify-center">
        <p className="text-white text-lg font-medium">{pergunta?.texto}</p>
      </div>

      {/* Opções */}
      <div className="grid grid-cols-2 gap-3 flex-1">
        {pergunta?.opcoes.map((opcao, i) => (
          <button
            key={opcao.id}
            onClick={() => responder(opcao)}
            disabled={!!selecionada || tempo <= 0}
            className={`${CORES[i]} rounded-2xl p-4 flex flex-col items-center justify-center gap-2 text-white font-bold transition-all ${selecionada && selecionada !== opcao.id ? 'opacity-30 scale-95' : 'scale-100'}`}
          >
            <span className="bg-black bg-opacity-20 rounded-lg w-10 h-10 flex items-center justify-center text-xl">
              {LETRAS[i]}
            </span>
            <span className="text-sm text-center">{opcao.texto}</span>
          </button>
        ))}
      </div>

      {/* Feedback de Resposta */}
      {resultado && (
        <div className={`fixed bottom-10 left-4 right-4 rounded-3xl p-6 text-center shadow-2xl animate-bounce ${resultado.correta ? 'bg-green-600' : 'bg-red-600'}`}>
          <p className="text-white font-black text-2xl mb-1">
            {resultado.correta ? 'CERTO! 🚀' : 'ERROU! ❌'}
          </p>
          <p className="text-white opacity-80 text-sm">Aguarde a próxima pergunta no telão...</p>
        </div>
      )}
    </div>
  )
}


// // app/jogar/page.js
// 'use client'
// import { useEffect, useState } from 'react'
// import { useRouter } from 'next/navigation'

// const CORES = ['bg-blue-600', 'bg-green-600', 'bg-orange-600', 'bg-purple-600']
// const LETRAS = ['A', 'B', 'C', 'D']

// export default function Jogar() {
//   const router = useRouter()
//   const [pergunta, setPergunta] = useState(null)
//   const [perguntas, setPerguntas] = useState([])
//   const [indice, setIndice] = useState(0)
//   const [selecionada, setSelecionada] = useState(null)
//   const [resultado, setResultado] = useState(null)
//   const [tempo, setTempo] = useState(20)
//   const [carregando, setCarregando] = useState(true)


// export default function Jogar() {
//   // 1. Crie o estado que estava faltando
//   const [quizStatus, setQuizStatus] = useState({ emAndamento: false, indice: 0 });
//   const [tela, setTela] = useState('espera');
  
//   // ... outros estados (participante, pergunta, etc)

//   // 2. O useEffect que deu erro agora vai funcionar
//   useEffect(() => {
//     if (quizStatus.emAndamento) {
//       setTela('jogo');
//     } else {
//       setTela('espera');
//     }
//   }, [quizStatus]); // Agora a variável existe!

//   // 3. Função para monitorar o status (Polling)
//   useEffect(() => {
//     if (!id) return;

//     const intervalo = setInterval(async () => {
//       try {
//         const res = await fetch(`/api/quiz/${id}/status`);
//         const data = await res.json();
        
//         // Atualiza o estado com o que vem da API de controle
//         setQuizStatus({
//           emAndamento: data.rodando,
//           indice: data.indice
//         });
//       } catch (err) {
//         console.error("Erro ao buscar status:", err);
//       }
//     }, 2000);

//     return () => clearInterval(intervalo);
//   }, [id]);

//   // ... restante do componente
// }


//   useEffect(() => {
//     const quizId = localStorage.getItem('quizId')
//     if (!quizId) { router.push('/'); return }

//     fetch(`/api/quiz/${quizId}`)
//       .then(r => r.json())
//       .then(data => {
//         setPerguntas(data.perguntas)
//         setPergunta(data.perguntas[0])
//         setTempo(data.perguntas[0].tempo)
//         setCarregando(false)
//       })
//   }, [])

  
//   useEffect(() => {
//     if (!pergunta || selecionada) return
//     const iv = setInterval(() => {
//       setTempo(t => {
//         if (t <= 1) { clearInterval(iv); return 0 }
//         return t - 1
//       })
//     }, 1000)
//     return () => clearInterval(iv)
//   }, [pergunta, selecionada])
  
//   useEffect(() => {
//     if (!pergunta) return
//     const quizId = localStorage.getItem('quizId')

//     const iv = setInterval(async () => {
//       const res = await fetch(`/api/quiz/${quizId}/controle`)
//       const data = await res.json()
//       const estado = data.estado || {}

//       if (estado.rodando && estado.indice === indice) {
//         const decorrido = Math.floor((Date.now() - estado.inicio) / 1000)
//         const restante = Math.max(0, estado.duracao - decorrido)
//         setTempo(restante)

//         if (restante <= 0) {
//           clearInterval(iv)
//         }
//       }
//     }, 1000)

//     return () => clearInterval(iv)
//   }, [pergunta, indice])

//   async function responder(opcao) {
//     if (selecionada) return
//     setSelecionada(opcao.id)

//     const participanteId = localStorage.getItem('participanteId')
//     const tempoUsado = pergunta.tempo - tempo

//     const res = await fetch('/api/quiz/responder', {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({
//         participanteId,
//         perguntaId: pergunta.id,
//         opcaoId: opcao.id,
//         tempoResposta: tempoUsado
//       })
//     })

//     const data = await res.json()
//     setResultado(data)
//   }

//   function proximaPergunta() {
//     const proximo = indice + 1
//     if (proximo >= perguntas.length) {
//       router.push('/fim')
//       return
//     }
//     setIndice(proximo)
//     setPergunta(perguntas[proximo])
//     setTempo(perguntas[proximo].tempo)
//     setSelecionada(null)
//     setResultado(null)
//   }

//   if (carregando) {
//     return (
//       <div className="min-h-screen bg-gray-950 flex items-center justify-center">
//         <p className="text-white text-lg">Carregando perguntas...</p>
//       </div>
//     )
//   }

//   return (
//     <div className="min-h-screen bg-gray-950 flex flex-col p-4 gap-4">
//       <div className="flex justify-between items-center">
//         <span className="text-gray-400 text-sm">
//           Pergunta {indice + 1} de {perguntas.length}
//         </span>
//         <span className={`text-lg font-semibold ${tempo <= 5 ? 'text-red-400' : 'text-white'}`}>
//           {tempo}s
//         </span>
//       </div>

//       <div className="w-full bg-gray-800 rounded-full h-2">
//         <div
//           className="bg-blue-500 h-2 rounded-full transition-all"
//           style={{ width: `${(tempo / pergunta.tempo) * 100}%` }}
//         />
//       </div>

//       <div className="bg-gray-900 rounded-2xl p-6 text-center">
//         <p className="text-white text-lg font-medium">{pergunta.texto}</p>
//       </div>

//       <div className="grid grid-cols-2 gap-3 flex-1">
//         {pergunta.opcoes.map((opcao, i) => (
//           <button
//             key={opcao.id}
//             onClick={() => responder(opcao)}
//             disabled={!!selecionada}
//             className={`${CORES[i]} rounded-2xl p-4 flex items-center gap-3 text-black font-medium text-left transition-opacity ${selecionada && selecionada !== opcao.id ? 'opacity-40' : ''}`}
//           >
//             <span className="bg-white bg-opacity-20 rounded-lg w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">
//               {LETRAS[i]}
//             </span>
//             {opcao.texto}
//           </button>
//         ))}
//       </div>

//       {resultado && (
//         <div className={`rounded-2xl p-4 text-center ${resultado.correta ? 'bg-green-900' : 'bg-red-900'}`}>
//           <p className="text-white font-semibold text-lg">
//             {resultado.correta ? `Correto! +${resultado.pontos} pontos` : 'Errado!'}
//           </p>
//           <button
//             onClick={proximaPergunta}
//             className="mt-3 bg-white bg-opacity-20 hover:bg-opacity-30 text-black rounded-xl px-6 py-2 transition-colors"
//           >
//             {indice + 1 >= perguntas.length ? 'Ver resultado' : 'Próxima'}
//           </button>
//         </div>
//       )}
//     </div>
//   )
// }