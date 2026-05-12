import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/src/lib/supabase';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search');
    const category = searchParams.get('category');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const page = searchParams.get('page') || '1';
    const limit = searchParams.get('limit') || '10';

    const from = (Number(page) - 1) * Number(limit);
    const to = from + Number(limit) - 1;

    let query = supabase
      .from('Produto')
      .select('*, categoria:Categoria(*)', { count: 'exact' });

    if (search) {
      query = query.or(`nome.ilike.%${search}%,descricao.ilike.%${search}%`);
    }
    if (category) {
      query = query.eq('categoriaId', category);
    }
    if (minPrice) {
      query = query.gte('preco', Number(minPrice));
    }
    if (maxPrice) {
      query = query.lte('preco', Number(maxPrice));
    }

    const { data, count, error } = await query
      .range(from, to)
      .order('createdAt', { ascending: false });

    if (error) {
      if (error.code === 'PGRST205') {
        return NextResponse.json({ data: [], meta: { total: 0, page: Number(page), limit: Number(limit), totalPages: 0 } });
      }
      throw error;
    }

    return NextResponse.json({
      data: data || [],
      meta: {
        total: count || 0,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil((count || 0) / Number(limit)),
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Erro ao buscar produtos' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { nome, descricao, preco, estoque, imagemUrl, vendedor, categoriaId } = body;
    
    if (!nome || !preco || !categoriaId || !vendedor) {
      return NextResponse.json({ error: 'Campos obrigatórios faltando: nome, preco, categoriaId, vendedor' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('Produto')
      .insert([{
        nome,
        descricao: descricao || '',
        preco: Number(preco),
        estoque: Number(estoque) || 0,
        imagemUrl: imagemUrl || null,
        vendedor,
        categoriaId,
        updatedAt: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message, details: error.details }, { status: 400 });
    }
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Erro interno ao criar produto' }, { status: 500 });
  }
}
