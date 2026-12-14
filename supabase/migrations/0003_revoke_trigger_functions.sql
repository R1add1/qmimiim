-- Funksionet e trigger-ave nuk duhet të thirren nga API-ja publike.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.on_price_insert() from public, anon, authenticated;
revoke execute on function public.on_price_change_before() from public, anon, authenticated;
