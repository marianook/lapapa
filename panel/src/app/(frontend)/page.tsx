import { redirect } from 'next/navigation'

// El panel no tiene página pública: la raíz lleva directo al ingreso.
export default function Inicio() {
  redirect('/admin')
}
