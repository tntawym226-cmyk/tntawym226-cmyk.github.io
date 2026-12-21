-- ============================================================
-- وضع الدعم: صاحب النظام يفتح كتاب عميل من الكونسول
-- Support mode: the owner opens a client's book from the console.
--
-- الزر «افتح بياناته» (cOpen في js/app.js) بيقرا صف العميل من workspaces
-- بـ client_id، وكل سياسات workspaces الحالية شرطها user_id = auth.uid()،
-- فصاحب النظام بياخد صفر صفوف مهما كان — والحالة دي بتطلع له رسالة
-- «العميل لسه ماعملش حساب» وهي غلط: العميل عمل حساب وبياناته موجودة.
-- مقيس لايف: عميل مربوط بـ client_id وعنده صف، والقراءة بنفس الشرط رجّعت 0.
--
-- التعديل الوحيد المطلوب سياستان: قراءة وتعديل لصاحب النظام. التعديل مطلوب
-- لأن pushSupport بيكتب في صف العميل بنفس الجلسة (PATCH بالـ client_id
-- والـ updated_at). وكل تعديل بيتسجل في admin_log باسمه (ده موجود بالفعل).
--
-- آمن يتشغل أكتر من مرة.
-- ============================================================

drop policy if exists workspaces_owner_support_read on public.workspaces;
create policy workspaces_owner_support_read on public.workspaces
  for select to authenticated
  using (public.am_owner());

drop policy if exists workspaces_owner_support_write on public.workspaces;
create policy workspaces_owner_support_write on public.workspaces
  for update to authenticated
  using (public.am_owner())
  with check (public.am_owner());

-- تحقق: لازم السياستين يظهروا مع سياسات المستخدم العادي
select policyname, cmd, roles::text as roles, qual, with_check
  from pg_policies
 where schemaname = 'public' and tablename = 'workspaces'
 order by policyname;
