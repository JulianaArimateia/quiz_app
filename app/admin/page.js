// app/admin/page.js
'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

const opcaoVazia = () => ({ texto: '', correta: false })
const LETRAS = ['A', 'B', 'C', 'D']
const CORES = ['bg-blue-600', 'bg-green-600', 'bg-orange-600', 'bg-purple-600']

export default function Admin() {
      const [tela, setTela] = useState('listagem')
      const [nome, setNome] = useState('')
      const [perguntas, setPerguntas] = useState([])
      const [textoPergunta, setTextoPergunta] = useState('')
      const [tempo, setTempo] = useState(20)
      const [opcoes, setOpcoes] = useState([opcaoVazia(), opcaoVazia(), opcaoVazia(), opcaoVazia()])
      const [quizCriado, setQuizCriado] = useState(null)
      const [carregando, setCarregando] = useState(false)
      const [erro, setErro] = useState('')
      const [quizesSalvos, setQuizesSalvos] = useState([]);
      const [participantes, setParticipantes] = useState([])
      const [respostas, setRespostas] = useState([])
      const [totalParticipantes, setTotalParticipantes] = useState(0)

      useEffect(() => {
            // Só inicia a busca se houver um quiz para monitorar
            if (!quizCriado?.id) return;

            buscarParticipantes();

            const intervalo = setInterval(() => {
                  buscarParticipantes();
            }, 2000);

            return () => clearInterval(intervalo);
      }, [quizCriado]); // Aqui deve ser o mesmo nome da variável que você usa no seu estado

      async function buscarParticipantes() {
            if (!quizCriado?.id) return;

            try {
                  const res = await fetch(`/api/quiz/${quizCriado.id}/participantes`);
                  const data = await res.json();

                  // Substitua 'setParticipantes' pelo nome do seu estado que guarda a lista
                  if (data.participantes) {
                        setParticipantes(data.participantes);
                  }
            } catch (error) {
                  console.error("Erro ao buscar participantes:", error);
            }
      }
      useEffect(() => {
            async function carregarQuizes() {
                  try {
                        const resposta = await fetch('/api/quiz'); // Substitua pela sua rota de API
                        const dados = await resposta.json();
                        setQuizesSalvos(dados);
                  } catch (erro) {
                        console.error("Erro ao buscar quizes:", erro);
                  }
            }

            carregarQuizes();
      }, []);

      useEffect(() => {
            if (tela !== 'gerenciar' || !quizCriado) return
            buscarDados()
            const iv = setInterval(buscarDados, 3000)
            return () => clearInterval(iv)
      }, [tela, quizCriado])

      async function buscarDados() {
            // // Verificação crítica: se não tem quizCriado ou quizId, não faz sentido buscar
            // if (!quizCriado || !quizCriado.quizId) {
            //       console.warn('⏸️ buscarDados abortado: quizCriado ou quizId está vazio', quizCriado);
            //       return;
            // }

            const quizId = quizCriado.quizId;
            console.log('🎯 Quiz ID atual:', quizId);

            try {
                  const urlPart = `/api/quiz/${quizId}/participantes`;
                  const urlResp = `/api/quiz/${quizId}/respostas`;

                  console.log('📡 Buscando participantes:', urlPart);

                  const [resPart, resResp] = await Promise.all([
                        fetch(urlPart),
                        fetch(urlResp)
                  ]);

                  if (!resPart.ok) {
                        console.error('❌ Erro na resposta da API de participantes:', resPart.status);
                        throw new Error(`API participantes retornou ${resPart.status}`);
                  }

                  // Tenta parsear JSON com segurança
                  let dadosPart;
                  try {
                        dadosPart = await resPart.json();
                  } catch (e) {
                        console.error('❌ Resposta da API de participantes não é JSON válido');
                        throw new Error('Resposta inválida da API');
                  }

                  console.log('📦 Dados participantes recebidos:', dadosPart);

                  // Extrai a lista de participantes (compatível com múltiplos formatos)
                  let listaParticipantes = [];
                  if (Array.isArray(dadosPart)) {
                        listaParticipantes = dadosPart;
                  } else if (dadosPart.participantes && Array.isArray(dadosPart.participantes)) {
                        listaParticipantes = dadosPart.participantes;
                  } else if (dadosPart.data && Array.isArray(dadosPart.data)) {
                        listaParticipantes = dadosPart.data;
                  }

                  console.log('👥 Lista de participantes extraída:', listaParticipantes);

                  // Processa respostas
                  let dadosResp = { porPergunta: [], totalParticipantes: 0 };
                  if (resResp.ok) {
                        try {
                              dadosResp = await resResp.json();
                        } catch (e) {
                              console.warn('⚠️ Resposta da API de respostas não é JSON, usando vazio');
                        }
                  }

                  setParticipantes(listaParticipantes);
                  setRespostas(dadosResp.porPergunta || []);
                  setTotalParticipantes(dadosResp.totalParticipantes || listaParticipantes.length);

            } catch (error) {
                  console.error('❌ Erro ao buscar dados:', error);
                  // Opcional: definir estado de erro para mostrar na UI
                  // setErro('Falha ao carregar participantes. Tente recarregar.');
            }
      }

      async function removerParticipante(participanteId) {
            await fetch(`/api/quiz/${quizCriado.id}/participantes`, {
                  method: 'DELETE',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ participanteId })
            })
            buscarDados()
      }

      function atualizarOpcao(i, campo, valor) {
            const novas = [...opcoes]
            if (campo === 'correta') {
                  novas.forEach((o, idx) => o.correta = idx === i)
            } else {
                  novas[i][campo] = valor
            }
            setOpcoes(novas)
      }

      function adicionarPergunta() {
            if (!textoPergunta.trim()) { setErro('Digite o texto da pergunta'); return }
            if (opcoes.some(o => !o.texto.trim())) { setErro('Preencha todas as opções'); return }
            if (!opcoes.some(o => o.correta)) { setErro('Marque a resposta correta'); return }
            setPerguntas([...perguntas, { texto: textoPergunta, tempo, opcoes: [...opcoes] }])
            setTextoPergunta('')
            setTempo(20)
            setOpcoes([opcaoVazia(), opcaoVazia(), opcaoVazia(), opcaoVazia()])
            setErro('')
      }

      function removerPergunta(i) {
            setPerguntas(perguntas.filter((_, idx) => idx !== i))
      }

      async function criarQuiz() {
            if (!nome.trim()) { setErro('Digite o nome do quiz'); return }
            if (perguntas.length === 0) { setErro('Adicione pelo menos uma pergunta'); return }
            setCarregando(true)
            setErro('')
            const res = await fetch('/api/quiz', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ nome, perguntas })
            })
            const data = await res.json()
            setCarregando(false)
            if (!res.ok) { setErro(data.erro); return }
            setQuizCriado(data)
            setTela('criado')
      }

      // Função para carregar um quiz existente no formulário para edição
      async function handleEditar(quiz) {
            try {
                  const res = await fetch(`/api/quiz/${quiz.id}`);
                  const dadosCompletos = await res.json();

                  setNome(dadosCompletos.nome);
                  setPerguntas(dadosCompletos.perguntas); // Carrega as perguntas salvas
                  setTela('criar'); // Muda para a tela de formulário
                  // Dica: você pode adicionar um state [idSendoEditado] para fazer um PUT depois
            } catch (e) {
                  console.error("Erro ao carregar detalhes do quiz:", e);
            }
      }


      if (tela === 'listagem') {
            return (
                  <div className="min-h-screen bg-gray-950 p-4 md:p-8 flex flex-col gap-6 items-center">
                        <div className="w-full max-w-4xl flex justify-between items-center">
                              <h1 className="text-white text-3xl font-bold">Meus Quizes</h1>
                              <button
                                    onClick={() => setTela('criar')}
                                    className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-xl font-semibold transition-all flex items-center gap-2"
                              >
                                    <span>+</span> Novo Quiz
                              </button>
                        </div>

                        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-4">
                              {quizesSalvos.length === 0 ? (
                                    <div className="col-span-full bg-gray-900 border-2 border-dashed border-gray-800 rounded-2xl p-12 text-center text-gray-500">
                                          Nenhum quiz encontrado. Comece criando um novo!
                                    </div>
                              ) : (
                                    quizesSalvos.map((quiz) => (
                                          <div key={quiz.id} className="bg-gray-900 border border-gray-800 rounded-2xl p-6 flex flex-col gap-4 hover:border-blue-500/50 transition-colors group">
                                                <div className="flex justify-between items-start">
                                                      <div>
                                                            <h3 className="text-white text-xl font-semibold group-hover:text-blue-400 transition-colors">
                                                                  {quiz.nome}
                                                            </h3>
                                                            <p className="text-gray-400 text-sm">{quiz.qtd_perguntas} perguntas</p>
                                                      </div>
                                                      <span className="bg-gray-800 text-gray-300 text-xs px-3 py-1 rounded-full">
                                                            PIN: {quiz.pin}
                                                      </span>
                                                </div>

                                                <div className="flex gap-2 mt-auto">
                                                      {/* Botão de Jogar/Gerenciar */}
                                                      <button
                                                            onClick={() => { setQuizCriado(quiz); setTela('gerenciar'); }}
                                                            className="flex-1 bg-gray-800 hover:bg-blue-900 text-blue-400 hover:text-white p-3 rounded-xl transition-all text-sm font-medium"
                                                      >
                                                            Jogar
                                                      </button>

                                                      {/* Botão de Editar */}
                                                      <button
                                                            onClick={() => handleEditar(quiz)}
                                                            className="bg-gray-800 hover:bg-yellow-900/50 text-yellow-500 p-3 rounded-xl transition-all"
                                                            title="Editar"
                                                      >
                                                            ✏️
                                                      </button>

                                                      {/* Botão de Excluir */}
                                                      <button
                                                            onClick={() => handleExcluir(quiz.id)}
                                                            className="bg-gray-800 hover:bg-red-900/50 text-red-500 p-3 rounded-xl transition-all"
                                                            title="Excluir"
                                                      >
                                                            🗑️
                                                      </button>
                                                </div>
                                          </div>
                                    ))
                              )}
                        </div>
                  </div>
            );
      }
      if (tela === 'criado' && quizCriado) {
            return (
                  <div className="min-h-screen bg-gray-950 p-4 md:p-8 flex flex-col gap-4 items-center justify-center">
                        <div className="bg-gray-900 rounded-2xl p-8 w-full max-w-2xl flex flex-col gap-4 text-center">
                              <div className="text-5xl">✅</div>
                              <h1 className="text-white text-xl font-semibold">Quiz criado!</h1>
                              <p className="text-gray-400 text-sm">Compartilhe o PIN com os participantes</p>
                              <div className="bg-gray-800 rounded-xl p-6">
                                    <p className="text-gray-400 text-xs mb-1">PIN da sala</p>
                                    <p className="text-white text-4xl md:text-6xl font-black tracking-[0.2em] font-mono">{quizCriado.pin}</p>
                              </div>
                              <div className="flex flex-col gap-2">
                                    <button
                                          onClick={() => setTela('gerenciar')}
                                          className="bg-green-600 hover:bg-green-500 text-white font-semibold rounded-xl p-4 transition-colors active:scale-95"
                                    >
                                          Gerenciar participantes
                                    </button>
                                    <Link
                                          href={`/telao/${quizCriado.quizId}`}
                                          className="bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl p-4 transition-colors text-center"
                                    >
                                          Abrir telão
                                    </Link>
                                    <button
                                          onClick={() => { setQuizCriado(null); setNome(''); setPerguntas([]); setTela('criar') }}
                                          className="text-gray-400 hover:text-white text-sm transition-colors active:scale-95"
                                    >
                                          Criar outro quiz
                                    </button>
                              </div>
                        </div>
                  </div>
            )
      }

      if (tela === 'gerenciar' && quizCriado) {
            return (
                  <div className="min-h-screen bg-gray-950 p-4 md:p-8 flex flex-col gap-4">
                        <div className="flex items-center justify-between pt-4">
                              <h1 className="text-white text-2xl font-semibold">Gerenciar sala</h1>
                              <div className="bg-gray-800 rounded-xl px-6 py-3">
                                    <span className="text-gray-400 text-sm">PIN </span>
                                    <span className="text-white text-3xl font-bold tracking-widest">{quizCriado.pin}</span>
                              </div>
                        </div>

                        {/* Grid de 2 colunas em telas médias/grandes */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                              {/* Coluna Esquerda */}
                              <div className="space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                          <div className="bg-gray-900 rounded-xl p-6 text-center">
                                                <p className="text-gray-400 text-sm mb-2">Participantes</p>
                                                <p className="text-white text-4xl font-bold">{participantes.length}</p>
                                          </div>
                                          <div className="bg-gray-900 rounded-xl p-6 text-center">
                                                <p className="text-gray-400 text-sm mb-2">Respostas</p>
                                                <p className="text-white text-4xl font-bold">
                                                      {respostas.reduce((acc, r) => acc + Number(r.responderam), 0)}
                                                </p>
                                          </div>
                                    </div>

                                    <div className="bg-gray-900 rounded-2xl p-6">
                                          <div className="flex items-center justify-between mb-4">
                                                <h2 className="text-white text-lg font-medium">Participantes</h2>
                                                <span className="text-gray-400 text-xs">Atualiza a cada 3s</span>
                                          </div>
                                          {participantes.length === 0 ? (
                                                <p className="text-gray-500 text-center py-8">
                                                      Aguardando participantes...
                                                </p>
                                          ) : (
                                                <div className="space-y-2 max-h-96 overflow-y-auto">
                                                      {participantes.map(p => (
                                                            <div key={p.id} className="flex items-center gap-3 bg-gray-800 rounded-xl p-4">
                                                                  <div className="w-10 h-10 rounded-full bg-blue-900 flex items-center justify-center text-blue-300 font-bold flex-shrink-0">
                                                                        {p.nome[0].toUpperCase()}
                                                                  </div>
                                                                  <div className="flex-1">
                                                                        <p className="text-white font-medium">{p.nome}</p>
                                                                        <p className="text-gray-400 text-sm">
                                                                              {p.respostas} respostas · {p.pontos} pts
                                                                        </p>
                                                                  </div>
                                                                  <button
                                                                        onClick={() => removerParticipante(p.id)}
                                                                        className="text-red-400 hover:text-red-300 text-sm transition-colors px-3 py-1 rounded-lg hover:bg-red-950 active:scale-95"
                                                                  >
                                                                        Remover
                                                                  </button>
                                                            </div>
                                                      ))}
                                                </div>
                                          )}
                                    </div>
                              </div>

                              {/* Coluna Direita */}
                              <div className="space-y-6">
                                    {respostas.length > 0 && (
                                          <div className="bg-gray-900 rounded-2xl p-6">
                                                <h2 className="text-white text-lg font-medium mb-4">Respostas por pergunta</h2>
                                                <div className="space-y-3">
                                                      {respostas.map(r => (
                                                            <div key={r.pergunta_id} className="bg-gray-800 rounded-xl p-4">
                                                                  <p className="text-white font-medium mb-3">{r.texto}</p>
                                                                  <div className="space-y-2">
                                                                        <div className="flex items-center gap-3">
                                                                              <div className="flex-1 bg-gray-700 rounded-full h-3">
                                                                                    <div
                                                                                          className="bg-blue-500 h-3 rounded-full transition-all"
                                                                                          style={{ width: totalParticipantes > 0 ? `${(r.responderam / totalParticipantes) * 100}%` : '0%' }}
                                                                                    />
                                                                              </div>
                                                                              <span className="text-gray-400 text-sm font-medium min-w-[60px]">
                                                                                    {r.responderam}/{totalParticipantes}
                                                                              </span>
                                                                        </div>
                                                                        <div className="flex justify-end">
                                                                              <span className="text-green-400 text-sm font-medium">
                                                                                    {r.corretas} corretas
                                                                              </span>
                                                                        </div>
                                                                  </div>
                                                            </div>
                                                      ))}
                                                </div>
                                          </div>
                                    )}

                                    <Link
                                          href={`/telao/${quizCriado.id}`}
                                          className="bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl p-5 transition-colors text-center text-lg block"
                                    >
                                          🎥 Abrir telão
                                    </Link>
                              </div>
                        </div>
                  </div>
            )
      }

      if (tela === 'criar') {
            return (
                  <div className="min-h-screen bg-gray-950 p-4 md:p-8 flex flex-col items-center">
                        {/* Header com botão voltar alinhado */}
                        <div className="w-full max-w-2xl flex items-center justify-between mb-8">
                              <button
                                    onClick={() => setTela('listagem')}
                                    className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors group"
                              >
                                    <span className="group-hover:-translate-x-1 transition-transform">←</span> Voltar
                              </button>
                              <h1 className="text-white text-2xl font-bold tracking-tight">Criar novo quiz</h1>
                              <div className="w-16"></div> {/* Espaçador para centralizar o título */}
                        </div>

                        <div className="w-full max-w-2xl flex flex-col gap-8">
                              {/* Seção: Nome do Quiz */}
                              <section className="flex flex-col gap-2">
                                    <label className="text-gray-400 text-sm font-medium ml-1">Título do Projeto</label>
                                    <input
                                          type="text"
                                          placeholder="Ex: Conhecimentos Gerais 2026"
                                          value={nome}
                                          onChange={e => setNome(e.target.value)}
                                          className="bg-gray-900/50 border border-gray-800 text-white rounded-2xl p-4 w-full outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all placeholder:text-gray-600"
                                    />
                              </section>

                              {/* Seção: Nova Pergunta (Card Destacado) */}
                              <section className="bg-gray-900/40 border border-gray-800 rounded-3xl p-6 flex flex-col gap-6 backdrop-blur-sm shadow-xl">
                                    <div className="flex justify-between items-center border-b border-gray-800 pb-4">
                                          <h2 className="text-blue-400 font-semibold flex items-center gap-2">
                                                <span className="bg-blue-500/10 p-1.5 rounded-lg">➕</span> Nova Pergunta
                                          </h2>
                                          <div className="flex items-center gap-3 bg-gray-950/50 p-1.5 rounded-xl border border-gray-800">
                                                <span className="text-gray-500 text-xs font-bold uppercase ml-2">Tempo:</span>
                                                <select
                                                      value={tempo}
                                                      onChange={e => setTempo(Number(e.target.value))}
                                                      className="bg-gray-800 text-white rounded-lg p-1 px-2 outline-none text-sm font-medium cursor-pointer hover:bg-gray-700 transition-colors"
                                                >
                                                      {[10, 15, 20, 30, 45, 60].map(t => (
                                                            <option key={t} value={t}>{t}s</option>
                                                      ))}
                                                </select>
                                          </div>
                                    </div>

                                    <input
                                          type="text"
                                          placeholder="O que você quer perguntar?"
                                          value={textoPergunta}
                                          onChange={e => setTextoPergunta(e.target.value)}
                                          className="bg-gray-950/50 border border-gray-800 text-white rounded-xl p-4 outline-none focus:border-blue-500 transition-all placeholder:text-gray-600 italic"
                                    />

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                          {opcoes.map((opcao, i) => (
                                                <div
                                                      key={i}
                                                      className={`relative flex items-center gap-3 p-1 rounded-2xl border transition-all ${opcao.correta
                                                            ? 'bg-gray-950 border-blue-500 ring-1 ring-blue-500'
                                                            : 'bg-gray-950/30 border-gray-800 hover:border-gray-700'
                                                            }`}
                                                >
                                                      <div className={`${CORES[i]} w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-lg`}>
                                                            {LETRAS[i]}
                                                      </div>
                                                      <input
                                                            type="text"
                                                            placeholder={`Opção ${LETRAS[i]}`}
                                                            value={opcao.texto}
                                                            onChange={e => atualizarOpcao(i, 'texto', e.target.value)}
                                                            className="bg-transparent text-white text-sm outline-none flex-1 py-3"
                                                      />
                                                      <label className="pr-4 cursor-pointer">
                                                            <input
                                                                  type="radio"
                                                                  name="correta"
                                                                  checked={opcao.correta}
                                                                  onChange={() => atualizarOpcao(i, 'correta', true)}
                                                                  className="w-5 h-5 accent-blue-500 cursor-pointer"
                                                            />
                                                      </label>
                                                </div>
                                          ))}
                                    </div>

                                    {erro && (
                                          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl flex items-center gap-2">
                                                <span>⚠️</span> {erro}
                                          </div>
                                    )}

                                    <button
                                          onClick={adicionarPergunta}
                                          className="bg-white text-black hover:bg-blue-400 hover:text-white font-bold rounded-2xl p-4 transition-all active:scale-[0.98] shadow-lg flex items-center justify-center gap-2"
                                    >
                                          <span>📥</span> Adicionar à lista
                                    </button>
                              </section>

                              {/* Seção: Perguntas Listadas */}
                              {perguntas.length > 0 && (
                                    <section className="flex flex-col gap-4">
                                          <h2 className="text-gray-400 text-sm font-medium ml-1 flex items-center gap-2">
                                                Perguntas no quiz <span className="bg-gray-800 text-white px-2 py-0.5 rounded-full text-xs">{perguntas.length}</span>
                                          </h2>
                                          <div className="flex flex-col gap-3">
                                                {perguntas.map((p, i) => (
                                                      <div key={i} className="bg-gray-900/60 border border-gray-800 rounded-2xl p-4 flex justify-between items-center group hover:border-gray-700 transition-all">
                                                            <div className="flex items-center gap-4">
                                                                  <span className="text-gray-600 font-mono text-lg font-bold">#{(i + 1).toString().padStart(2, '0')}</span>
                                                                  <div>
                                                                        <p className="text-white text-sm font-medium">{p.texto}</p>
                                                                        <p className="text-gray-500 text-xs mt-0.5">{p.tempo}s • {p.opcoes.length} opções</p>
                                                                  </div>
                                                            </div>
                                                            <button
                                                                  onClick={() => removerPergunta(i)}
                                                                  className="text-gray-600 hover:text-red-400 p-2 rounded-lg hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                                                            >
                                                                  Remover
                                                            </button>
                                                      </div>
                                                ))}
                                          </div>
                                    </section>
                              )}

                              {/* Botão Finalizar */}
                              <button
                                    onClick={criarQuiz}
                                    disabled={carregando}
                                    className="bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-600 text-white p-5 rounded-3xl font-black text-lg tracking-wide transition-all shadow-2xl shadow-blue-900/20 mb-12 active:scale-[0.98]"
                              >
                                    {carregando ? 'Processando...' : 'FINALIZAR E SALVAR QUIZ'}
                              </button>
                        </div>
                  </div>
                  // <div className="min-h-screen bg-gray-950 p-4 md:p-8 flex flex-col gap-4 items-center">
                  //       <button onClick={() => setTela('listagem')} className="text-gray-400 self-start">← Voltar</button>
                  //       <h1 className="text-white text-2xl font-semibold">Criar novo quiz</h1>

                  //       <input
                  //             type="text"
                  //             placeholder="Nome do quiz"
                  //             value={nome}
                  //             onChange={e => setNome(e.target.value)}
                  //             className="bg-gray-800 text-white rounded-xl p-4 w-full max-w-2xl outline-none focus:ring-2 focus:ring-blue-500"
                  //       />
                  //             <div className="bg-gray-900 rounded-2xl p-4 flex flex-col gap-3">
                  //                   <h2 className="text-white font-medium">Nova pergunta</h2>
                  //                   <input
                  //                         type="text"
                  //                         placeholder="Texto da pergunta"
                  //                         value={textoPergunta}
                  //                         onChange={e => setTextoPergunta(e.target.value)}
                  //                         className="bg-gray-800 text-white rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500"
                  //                   />
                  //                   <div className="flex items-center gap-2">
                  //                         <span className="text-gray-400 text-sm">Tempo:</span>
                  //                         <select
                  //                               value={tempo}
                  //                               onChange={e => setTempo(Number(e.target.value))}
                  //                               className="bg-gray-800 text-white rounded-lg p-2 outline-none"
                  //                         >
                  //                               {[10, 15, 20, 30, 45, 60].map(t => (
                  //                                     <option key={t} value={t}>{t}s</option>
                  //                               ))}
                  //                         </select>
                  //                   </div>
                  //                   <div className="grid grid-cols-2 gap-2">
                  //                         {opcoes.map((opcao, i) => (
                  //                               <div key={i} className={`${CORES[i]} rounded-xl p-3 flex flex-col gap-2`}>
                  //                                     <div className="flex items-center gap-2">
                  //                                           <span className="bg-white bg-opacity-20 rounded-md w-6 h-6 flex items-center justify-center text-black text-xs font-bold flex-shrink-0">
                  //                                                 {LETRAS[i]}
                  //                                           </span>
                  //                                           <input
                  //                                                 type="text"
                  //                                                 placeholder={`Opção ${LETRAS[i]}`}
                  //                                                 value={opcao.texto}
                  //                                                 onChange={e => atualizarOpcao(i, 'texto', e.target.value)}
                  //                                                 className="bg-white bg-opacity-20 text-black placeholder:text-gray-500 placeholder:opacity-60 rounded-lg p-1.5 text-sm outline-none w-full"
                  //                                           />
                  //                                     </div>
                  //                                     <label className="flex items-center gap-2 cursor-pointer">
                  //                                           <input
                  //                                                 type="radio"
                  //                                                 name="correta"
                  //                                                 checked={opcao.correta}
                  //                                                 onChange={() => atualizarOpcao(i, 'correta', true)}
                  //                                                 className="accent-white"
                  //                                           />
                  //                                           <span className="text-black text-xs">Correta</span>
                  //                                     </label>
                  //                               </div>
                  //                         ))}
                  //                   </div>
                  //                   {erro && <p className="text-red-400 text-sm">{erro}</p>}
                  //                   <button
                  //                         onClick={adicionarPergunta}
                  //                         className="bg-gray-700 hover:bg-gray-600 text-white rounded-xl p-3 transition-colors active:scale-95"
                  //                   >
                  //                         Adicionar pergunta
                  //                   </button>
                  //             </div>

                  //             {perguntas.length > 0 && (
                  //                   <div className="flex flex-col gap-2">
                  //                         <h2 className="text-white font-medium">
                  //                               Perguntas adicionadas ({perguntas.length})
                  //                         </h2>
                  //                         {perguntas.map((p, i) => (
                  //                               <div key={i} className="bg-gray-900 rounded-xl p-4 flex justify-between items-center">
                  //                                     <div>
                  //                                           <p className="text-white text-sm font-medium">{p.texto}</p>
                  //                                           <p className="text-gray-400 text-xs">{p.tempo}s · {p.opcoes.length} opções</p>
                  //                                     </div>
                  //                                     <button
                  //                                           onClick={() => removerPergunta(i)}
                  //                                           className="text-red-400 hover:text-red-300 text-sm transition-colors active:scale-95"
                  //                                     >
                  //                                           Remover
                  //                                     </button>
                  //                               </div>
                  //                         ))}
                  //                   </div>
                  //             )}

                  //       <button
                  //             onClick={criarQuiz}
                  //             disabled={carregando}
                  //             className="bg-blue-600 text-white p-4 rounded-xl font-bold w-full max-w-2xl"
                  //       >
                  //             {carregando ? 'Salvando...' : 'Finalizar e Salvar'}
                  //       </button>
                  // </div>
            );
      }
      async function handleExcluir(id) {
            if (!confirm("Tem certeza que deseja excluir este quiz para sempre?")) return;

            try {
                  const res = await fetch(`/api/quiz/${id}`, {
                        method: 'DELETE',
                  });

                  if (res.ok) {
                        // Remove o quiz da lista no estado local para ele sumir da tela na hora
                        setQuizesSalvos(prev => prev.filter(quiz => quiz.id !== id));
                  } else {
                        alert("Erro ao excluir o quiz do banco de dados.");
                  }
            } catch (error) {
                  console.error("Erro na requisição de exclusão:", error);
            }
      }
      return (
            <div className="min-h-screen bg-gray-950 p-4 md:p-8 flex flex-col gap-6 items-center">
                  <div className="w-full max-w-4xl flex justify-between items-center">
                        <h1 className="text-white text-3xl font-bold">Meus Quizes</h1>
                        <button
                              onClick={() => setTela('criar')}
                              className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-xl font-semibold transition-all flex items-center gap-2"
                        >
                              <span>+</span> Novo Quiz
                        </button>
                  </div>

                  <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-4">
                        {quizesSalvos.length === 0 ? (
                              <div className="col-span-full bg-gray-900 border-2 border-dashed border-gray-800 rounded-2xl p-12 text-center text-gray-500">
                                    Nenhum quiz encontrado. Comece criando um novo!
                              </div>
                        ) : (
                              quizesSalvos.map((quiz) => (
                                    <div key={quiz.id} className="bg-gray-900 border border-gray-800 rounded-2xl p-6 flex flex-col gap-4 hover:border-blue-500/50 transition-colors group">
                                          <div className="flex justify-between items-start">
                                                <div>
                                                      <h3 className="text-white text-xl font-semibold group-hover:text-blue-400 transition-colors">
                                                            {quiz.nome}
                                                      </h3>
                                                      <p className="text-gray-400 text-sm">{quiz.qtd_perguntas} perguntas</p>
                                                </div>
                                                <span className="bg-gray-800 text-gray-300 text-xs px-3 py-1 rounded-full">
                                                      PIN: {quiz.pin}
                                                </span>
                                          </div>

                                          <div className="flex gap-2 mt-auto">
                                                {/* Botão de Jogar/Gerenciar */}
                                                <button
                                                      onClick={() => { setQuizCriado(quiz); setTela('gerenciar'); }}
                                                      className="flex-1 bg-gray-800 hover:bg-blue-900 text-blue-400 hover:text-white p-3 rounded-xl transition-all text-sm font-medium"
                                                >
                                                      Jogar
                                                </button>

                                                {/* Botão de Editar */}
                                                <button
                                                      onClick={() => handleEditar(quiz)}
                                                      className="bg-gray-800 hover:bg-yellow-900/50 text-yellow-500 p-3 rounded-xl transition-all"
                                                      title="Editar"
                                                >
                                                      ✏️
                                                </button>

                                                {/* Botão de Excluir */}
                                                <button
                                                      onClick={() => handleExcluir(quiz.id)}
                                                      className="bg-gray-800 hover:bg-red-900/50 text-red-500 p-3 rounded-xl transition-all"
                                                      title="Excluir"
                                                >
                                                      🗑️
                                                </button>
                                          </div>
                                    </div>
                              ))
                        )}
                  </div>
            </div>
      );


}