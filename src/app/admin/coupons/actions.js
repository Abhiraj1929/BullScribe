'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { normalizeCouponCode } from '@/lib/coupons';

export async function createCouponAction(prevState, formData) {
  const code = normalizeCouponCode(formData.get('code'));
  const discountType = String(formData.get('discount_type') || '');
  const discountValue = Number(formData.get('discount_value'));
  const appliesTo = String(formData.get('applies_to') || 'first_cycle');
  const expiresRaw = String(formData.get('expires_at') || '').trim();

  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) {
    return { error: 'Code must be 3–24 letters, numbers, - or _.', success: null };
  }
  if (discountType !== 'percent' && discountType !== 'flat') {
    return { error: 'Choose a discount type.', success: null };
  }
  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    return { error: 'Enter a positive discount value.', success: null };
  }
  if (discountType === 'percent' && discountValue > 100) {
    return { error: 'A percentage discount cannot exceed 100.', success: null };
  }
  if (appliesTo !== 'first_cycle' && appliesTo !== 'all_cycles') {
    return { error: 'Choose what the coupon applies to.', success: null };
  }
  if (expiresRaw && Number.isNaN(Date.parse(expiresRaw))) {
    return { error: 'Invalid expiry date.', success: null };
  }

  const { supabase, user } = await requireAdmin('/admin/coupons');

  const { error } = await supabase.from('coupons').insert({
    code,
    discount_type: discountType,
    discount_value: discountValue,
    applies_to: appliesTo,
    expires_at: expiresRaw ? new Date(expiresRaw).toISOString() : null,
    created_by: user.id,
  });

  if (error) {
    if (error.code === '23505' || /duplicate/i.test(error.message || '')) {
      return { error: `The code ${code} already exists.`, success: null };
    }
    if (/applies_to/i.test(error.message || '')) {
      return {
        error: 'Missing applies_to column — run supabase/migrations/0005_coupon_first_cycle.sql.',
        success: null,
      };
    }
    return {
      error: 'Could not create the coupon — run supabase/migrations/0004_coupons.sql first.',
      success: null,
    };
  }

  revalidatePath('/admin/coupons');
  return { error: null, success: `Coupon ${code} created.` };
}

/**
 * Delete = mark invalid (`is_active = false`). The row stays so past checkouts
 * keep their history, and it can be restored from the same table.
 */
export async function setCouponActiveAction(id, isActive) {
  if (!id) return { error: 'Missing coupon id.' };

  const { supabase } = await requireAdmin('/admin/coupons');

  const { data, error } = await supabase
    .from('coupons')
    .update({ is_active: Boolean(isActive) })
    .eq('id', id)
    .select('code')
    .maybeSingle();

  if (error || !data) {
    return {
      error: 'Could not update the coupon — run supabase/migrations/0004_coupons.sql first.',
    };
  }

  revalidatePath('/admin/coupons');
  return { error: null, code: data.code };
}
