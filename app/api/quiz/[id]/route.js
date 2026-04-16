// app/api/quiz/[id]/route.js
import { db } from '../../../../lib/db'
import { NextResponse } from 'next/server'


// export async function GET(request, { params }) {
//   const { id } = await params

//   const [perguntas] = await db.query(
//     `SELECT p.id, p.texto, p.tempo, p.ordem,
//             o.id as opcao_id, o.texto as opcao_texto
//      FROM perguntas p
//      JOIN opcoes o ON o.pergunta_id = p.id
//      WHERE p.quiz_id = ?
//      ORDER BY p.ordem, o.id`,
//     [id]
//   )

//   if (perguntas.length === 0) {
//     return NextResponse.json(
//       { erro: 'Quiz não encontrado ou sem perguntas' },
//       { status: 404 }
//     )
//   }

//   const perguntasFormatadas = []
//   for (const row of perguntas) {
//     let pergunta = perguntasFormatadas.find(p => p.id === row.id)
//     if (!pergunta) {
//       pergunta = {
//         id: row.id,
//         texto: row.texto,
//         tempo: row.tempo,
//         ordem: row.ordem,
//         opcoes: []
//       }
//       perguntasFormatadas.push(pergunta)
//     }
//     pergunta.opcoes.push({
//       id: row.opcao_id,
//       texto: row.opcao_texto
//     })
//   }

//   return NextResponse.json({ ok: true, perguntas: perguntasFormatadas })
// }


export async function GET(request, { params }) {
  // 1. Aguarda os parâmetros
  const { id } = await params

  // Segurança: se o ID for inválido, já para aqui
  if (!id || id === 'undefined') {
    return NextResponse.json({ erro: 'ID do quiz não fornecido' }, { status: 400 })
  }

  try {
    console.log(`🔎 Buscando quiz no banco para o ID: ${id}`)

    // 2. Busca o quiz
    const [quizzes] = await db.query('SELECT * FROM quizzes WHERE id = ?', [id])
    
    if (!quizzes || quizzes.length === 0) {
      console.log('⚠️ Quiz não encontrado no banco.')
      return NextResponse.json({ erro: 'Quiz não encontrado' }, { status: 404 })
    }

    const quiz = quizzes[0]

    // 3. Busca as perguntas
    const [perguntas] = await db.query(
      'SELECT * FROM perguntas WHERE quiz_id = ? ORDER BY ordem ASC', 
      [id]
    )
    console.log(`📦 Perguntas encontradas: ${perguntas.length}`)

    // 4. Busca as opções para cada pergunta
    for (let i = 0; i < perguntas.length; i++) {
      const [opcoes] = await db.query(
        'SELECT * FROM opcoes WHERE pergunta_id = ?', 
        [perguntas[i].id]
      )
      perguntas[i].opcoes = opcoes
    }

    // 5. RETORNO CRÍTICO: Garantimos que o objeto não vá vazio
    const respostafinal = { ...quiz, perguntas }
    return NextResponse.json(respostafinal)

  } catch (error) {
    console.error('❌ Erro no Banco de Dados:', error)
    return NextResponse.json({ erro: 'Falha interna no servidor', detalhes: error.message }, { status: 500 })
  }
}

// Mantenha seu export async function DELETE abaixo daqui...

export async function DELETE(request, { params }) {
  const { id } = await params;

  try {
    // 1. Limpar as RESPOSTAS (netos)
    // As respostas estão ligadas às perguntas, que estão ligadas ao quiz
    await db.query(`
      DELETE FROM respostas 
      WHERE pergunta_id IN (SELECT id FROM perguntas WHERE quiz_id = ?)
    `, [id]);

    // 2. Limpar os PARTICIPANTES (opcional, se houver vínculo direto)
    // Se sua tabela de participantes tiver quiz_id, limpe-os também:
    await db.query('DELETE FROM participantes WHERE quiz_id = ?', [id]);

    // 3. Limpar as OPÇÕES (filhos das perguntas)
    await db.query(`
      DELETE FROM opcoes 
      WHERE pergunta_id IN (SELECT id FROM perguntas WHERE quiz_id = ?)
    `, [id]);

    // 4. Limpar as PERGUNTAS (filhos do quiz)
    await db.query('DELETE FROM perguntas WHERE quiz_id = ?', [id]);

    // 5. Finalmente, deletar o QUIZ (o pai)
    await db.query('DELETE FROM quizzes WHERE id = ?', [id]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('❌ Erro detalhado ao excluir:', error);
    return NextResponse.json({ erro: 'Falha ao limpar dependências do banco' }, { status: 500 });
  }
}