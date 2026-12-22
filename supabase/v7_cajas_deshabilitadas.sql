-- Permite deshabilitar una caja entera: sus libros dejan de contar como stock
-- (y por lo tanto salen del catálogo) sin borrar nada de la base.
-- Ejecutar en el SQL Editor de Supabase.

alter table public.cajas
  add column if not exists activa boolean not null default true;

drop policy if exists "cajas_update_admin" on public.cajas;
create policy "cajas_update_admin" on public.cajas
  for update using (public.is_admin()) with check (public.is_admin());

-- books.stock = suma de las cajas habilitadas del producto.
-- Una caja que no figura en la tabla cajas cuenta como habilitada.
create or replace function public.sync_book_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_producto_id uuid;
begin
  v_producto_id := coalesce(new.producto_id, old.producto_id);

  update public.books
  set stock = (
    select coalesce(sum(u.cantidad), 0)
    from public.ubicaciones u
    where u.producto_id = v_producto_id
      and not exists (
        select 1 from public.cajas c
        where c.nombre = u.caja and not c.activa
      )
  )
  where id = v_producto_id;

  return null;
end;
$$;

-- Al habilitar, deshabilitar o borrar una caja, recalcula el stock de sus libros.
create or replace function public.sync_caja_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caja text;
begin
  v_caja := coalesce(new.nombre, old.nombre);

  update public.books b
  set stock = (
    select coalesce(sum(u.cantidad), 0)
    from public.ubicaciones u
    where u.producto_id = b.id
      and not exists (
        select 1 from public.cajas c
        where c.nombre = u.caja and not c.activa
      )
  )
  where b.id in (
    select producto_id from public.ubicaciones where caja = v_caja
  );

  return null;
end;
$$;

drop trigger if exists cajas_sync_stock on public.cajas;
create trigger cajas_sync_stock
  after insert or update of activa or delete on public.cajas
  for each row execute procedure public.sync_caja_stock();
