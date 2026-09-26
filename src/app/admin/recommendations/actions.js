'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';

function readRecommendation(formData) {
  const symbol = String(formData.get('symbol') || '').trim().toUpperCase();
  const companyName = String(formData.get('company_name') || '').trim();
  const buyRange = String(formData.get('buy_range') || '').trim();
  const targetPrice = Number(formData.get('target_price'));
  const stopLossRaw = String(formData.get('stop_loss') || '').trim();
  const stopLoss = stopLossRaw ? Number(stopLossRaw) : null;
  const rationale = String(formData.get('rationale') || '').trim();
  const isPublished = formData.get('is_published') === 'on';

  if (!symbol || symbol.length > 20) return { error: 'Symbol is required (max 20 chars).' };
  if (!companyName) return { error: 'Company name is required.' };
  if (!buyRange) return { error: 'Buy range is required.' };
  if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
    return { error: 'Target price must be a positive number.' };
  }
  if (stopLoss !== null && (!Number.isFinite(stopLoss) || stopLoss <= 0)) {
    return { error: 'Stop-loss must be a positive number or left empty.' };
  }
  if (rationale.length < 20) return { error: 'Rationale must be at least 20 characters.' };

  return {
    value: {
      symbol,
      company_name: companyName,
      buy_range: buyRange,
      target_price: targetPrice,
      stop_loss: stopLoss,
      rationale,
      is_published: isPublished,
    },
  };
}

function revalidateRecommendations() {
  revalidatePath('/admin/recommendations');
  revalidatePath('/dashboard/recommendations');
  revalidatePath('/dashboard');
}

export async function createRecommendationAction(prevState, formData) {
  const parsed = readRecommendation(formData);
  if (parsed.error) return { error: parsed.error, success: null };

  const { supabase, user } = await requireAdmin('/admin/recommendations');
  const { error } = await supabase
    .from('stock_recommendations')
    .insert({ ...parsed.value, created_by: user.id });

  if (error) {
    return { error: 'Could not create the recommendation.', success: null };
  }

  revalidateRecommendations();
  return { error: null, success: 'Recommendation created.' };
}

export async function updateRecommendationAction(prevState, formData) {
  const id = String(formData.get('id') || '');
  if (!id) return { error: 'Missing recommendation id.', success: null };

  const parsed = readRecommendation(formData);
  if (parsed.error) return { error: parsed.error, success: null };

  const { supabase } = await requireAdmin('/admin/recommendations');
  const { error } = await supabase
    .from('stock_recommendations')
    .update(parsed.value)
    .eq('id', id);

  if (error) {
    return { error: 'Could not update the recommendation.', success: null };
  }

  revalidateRecommendations();
  return { error: null, success: 'Recommendation updated.' };
}

export async function deleteRecommendationAction(id) {
  const { supabase } = await requireAdmin('/admin/recommendations');

  const { error } = await supabase.from('stock_recommendations').delete().eq('id', id);
  if (error) {
    return { error: 'Could not delete the recommendation.' };
  }

  revalidateRecommendations();
  return { error: null };
}

export async function togglePublishAction(id, nextValue) {
  const { supabase } = await requireAdmin('/admin/recommendations');

  const { error } = await supabase
    .from('stock_recommendations')
    .update({ is_published: Boolean(nextValue) })
    .eq('id', id);

  if (error) {
    return { error: 'Could not change the publish state.' };
  }

  revalidateRecommendations();
  return { error: null };
}
