'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';

export async function updateProfileAction(prevState, formData) {
  const fullName = String(formData.get('full_name') || '').trim();

  if (fullName.length < 2 || fullName.length > 80) {
    return { error: 'Name must be between 2 and 80 characters.', success: null };
  }

  const { supabase, user } = await requireUser('/dashboard/settings');

  const { error } = await supabase
    .from('profiles')
    .update({ full_name: fullName })
    .eq('user_id', user.id);

  if (error) {
    return { error: 'Could not save your name. Please try again.', success: null };
  }

  revalidatePath('/dashboard', 'layout');
  return { error: null, success: 'Profile updated.' };
}

export async function changePasswordAction(prevState, formData) {
  const password = String(formData.get('password') || '');
  const confirmation = String(formData.get('confirmation') || '');

  if (password.length < 8) {
    return { error: 'Password must be at least 8 characters.', success: null };
  }
  if (password !== confirmation) {
    return { error: 'Passwords do not match.', success: null };
  }

  const { supabase } = await requireUser('/dashboard/settings');
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: error.message || 'Could not update the password.', success: null };
  }

  return { error: null, success: 'Password updated.' };
}
