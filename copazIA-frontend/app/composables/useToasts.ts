import type { ToastItem } from '~/types/api'

let proximoId = 1

export function useToasts() {
  const toasts = useState<ToastItem[]>('toasts', () => [])

  function mostrar(tipo: ToastItem['tipo'], mensagem: string) {
    const id = proximoId++
    toasts.value = [...toasts.value, { id, tipo, mensagem }]
    window.setTimeout(() => dispensar(id), 4200)
  }

  function dispensar(id: number) {
    toasts.value = toasts.value.filter((item) => item.id !== id)
  }

  return {
    toasts,
    sucesso: (mensagem: string) => mostrar('sucesso', mensagem),
    erro: (mensagem: string) => mostrar('erro', mensagem),
    alerta: (mensagem: string) => mostrar('alerta', mensagem),
    dispensar,
  }
}
