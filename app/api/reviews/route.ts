import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/src/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { produtoId, nota, comentario, autor } = body;

    if (!produtoId || !nota || !autor) {
      return NextResponse.json({ error: 'Campos obrigatórios faltando' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('Avaliacao')
      .insert([{
        produtoId,
        nota: Number(nota),
        comentario: comentario || '',
        autor
      }])
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao criar avaliação' }, { status: 500 });
  }
}
