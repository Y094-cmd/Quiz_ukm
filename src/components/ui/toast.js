/**
 * Penyimpan notifikasi ringan (toast) tanpa konteks React.
 *
 * Dipakai agar komponen mana pun dapat memunculkan notifikasi cukup dengan
 * memanggil toast.success(...) tanpa perlu menerima prop atau konteks.
 * Penyajian visualnya dilakukan oleh <ToastHost /> yang dipasang sekali
 * di AppRouter.
 */

let items = []
let listeners = new Set()
let counter = 0

function emit() {
  listeners.forEach((listener) => listener(items))
}

function push({ title, description, tone = 'info', duration = 4000 }) {
  const id = ++counter
  items = [...items, { id, title, description, tone }]
  emit()

  if (duration > 0) {
    setTimeout(() => dismiss(id), duration)
  }

  return id
}

export function dismiss(id) {
  items = items.filter((item) => item.id !== id)
  emit()
}

export function subscribe(listener) {
  listeners.add(listener)
  listener(items)
  return () => listeners.delete(listener)
}

export const toast = {
  success: (title, description) => push({ title, description, tone: 'success' }),
  error: (title, description) => push({ title, description, tone: 'danger', duration: 6000 }),
  warning: (title, description) => push({ title, description, tone: 'warning' }),
  info: (title, description) => push({ title, description, tone: 'info' }),
}

export default toast
