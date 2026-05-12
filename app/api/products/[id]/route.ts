import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/src/lib/supabase';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { data, error } = await supabase
      .from('Produto')
      .select('*, categoria:Categoria(*), avaliacoes:Avaliacao(*)')
      .eq('id', id)
      .single();

    if (error || !data) {
      return NextResponse.json({ error: 'Produto não encontrado' }, { status: 404 });
    }
    
    if (data.avaliacoes) {
      data.avaliacoes.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar produto' }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { nome, descricao, preco, estoque, imagemUrl, vendedor, categoriaId } = body;
    
    const updateData: any = {};
    if (nome) updateData.nome = nome;
    if (descricao) updateData.descricao = descricao;
    if (preco) updateData.preco = Number(preco);
    if (estoque) updateData.estoque = Number(estoque);
    if (imagemUrl !== undefined) updateData.imagemUrl = imagemUrl;
    if (vendedor) updateData.vendedor = vendedor;
    if (categoriaId) updateData.categoriaId = categoriaId;
    updateData.updatedAt = new Date().toISOString();

    const { data, error } = await supabase
      .from('Produto')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao atualizar produto' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Check if exists
    const { data: existingProduct, error: findError } = await supabase
      .from('Produto')
      .select('id')
      .eq('id', id)
      .single();

    if (findError || !existingProduct) {
      return NextResponse.json({ error: 'Produto não encontrado' }, { status: 404 });
    }

    // Clean dependencies
    await Promise.all([
      supabase.from('Avaliacao').delete().eq('produtoId', id),
      supabase.from('ItemPedido').delete().eq('produtoId', id)
    ]);

    // Delete product
    const { error: delError } = await supabase
      .from('Produto')
      .delete()
      .eq('id', id);

    if (delError) {
      return NextResponse.json({ error: delError.message }, { status: 400 });
    }

    return NextResponse.json({ message: 'Produto removido com sucesso' });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao excluir produto' }, { status: 500 });
  }
}
