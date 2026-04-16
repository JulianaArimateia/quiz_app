// app/api/quiz/route.js
import { db } from '../../../lib/db'
import { NextResponse } from 'next/server'

function gerarPin() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(request) {
  const { nome, perguntas } = await request.json()

  if (!nome || !perguntas || perguntas.length === 0) {
    return NextResponse.json(
      { erro: 'Nome e perguntas são obrigatórios' },
      { status: 400 }
    )
  }

  const pin = gerarPin()
  const quizId = crypto.randomUUID()

  await db.query(
    'INSERT INTO quizzes (id, nome, pin) VALUES (?, ?, ?)',
    [quizId, nome, pin]
  )

  for (let i = 0; i < perguntas.length; i++) {
    const pergunta = perguntas[i]
    const perguntaId = crypto.randomUUID()

    await db.query(
      'INSERT INTO perguntas (id, quiz_id, texto, tempo, ordem) VALUES (?, ?, ?, ?, ?)',
      [perguntaId, quizId, pergunta.texto, pergunta.tempo || 20, i + 1]
    )

    for (const opcao of pergunta.opcoes) {
      await db.query(
        'INSERT INTO opcoes (id, pergunta_id, texto, correta) VALUES (?, ?, ?, ?)',
        [crypto.randomUUID(), perguntaId, opcao.texto, opcao.correta]
      )
    }
  }

  return NextResponse.json({ ok: true, quizId, pin })
}

export async function GET() {
  const [quizzes] = await db.query(`
    SELECT q.*, 
    (SELECT COUNT(*) FROM perguntas WHERE quiz_id = q.id) as qtd_perguntas
    FROM quizzes q 
    ORDER BY criado_em DESC
  `)
  
  return NextResponse.json(quizzes) // Retorna o array direto
}


// export async function GET() {
//   const [quizzes] = await db.query(
//     'SELECT * FROM quizzes ORDER BY criado_em DESC'
//   )
//   // Retorna apenas o array de quizzes diretamente
//  return NextResponse.json(quizzes)
//   return NextResponse.json({ ok: true, quizzes })
// }