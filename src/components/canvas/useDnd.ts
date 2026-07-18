/**
 * Shared drag & drop helpers for the canvas.
 *
 * Protocol (ARCHITECTURE.md "DnD protocol"):
 * - New element: dataTransfer type `application/x-new-element`, data = registry type
 * - Move:        dataTransfer type `application/x-move-element`, data = element id
 *
 * Drop targets resolve a (parentId, index) pair and call the builder store.
 */
import { useBuilderStore } from '@/stores/builder'

export const NEW_ELEMENT_MIME = 'application/x-new-element'
export const MOVE_ELEMENT_MIME = 'application/x-move-element'

export type DropPosition = 'before' | 'after' | 'inside'

export interface DndPayload {
  kind: 'new' | 'move'
  /** registry type (new) or element id (move) */
  value: string
}

/** True when the drag carries one of our payload types (readable during dragover). */
export function hasDndPayload(e: DragEvent): boolean {
  const types = e.dataTransfer?.types
  if (!types) return false
  return types.includes(NEW_ELEMENT_MIME) || types.includes(MOVE_ELEMENT_MIME)
}

/** Read the payload on drop (data is only accessible in the drop event). */
export function readDndPayload(e: DragEvent): DndPayload | null {
  const dt = e.dataTransfer
  if (!dt) return null
  const id = dt.getData(MOVE_ELEMENT_MIME)
  if (id) return { kind: 'move', value: id }
  const type = dt.getData(NEW_ELEMENT_MIME)
  if (type) return { kind: 'new', value: type }
  return null
}

/** Mark a dragstart as a move of the given element id. */
export function startMove(e: DragEvent, id: string) {
  if (!e.dataTransfer) return
  e.dataTransfer.setData(MOVE_ELEMENT_MIME, id)
  e.dataTransfer.effectAllowed = 'move'
}

/**
 * Compute the drop position relative to a hovered wrapper from the pointer Y.
 * When `allowInside` (empty container body) the middle band counts as "inside".
 */
export function dropPositionFor(
  e: DragEvent,
  el: HTMLElement,
  allowInside: boolean,
): DropPosition {
  const rect = el.getBoundingClientRect()
  const y = e.clientY - rect.top
  if (allowInside) {
    const t = rect.height > 0 ? y / rect.height : 0.5
    if (t > 0.25 && t < 0.75) return 'inside'
    return t <= 0.25 ? 'before' : 'after'
  }
  return y < rect.height / 2 ? 'before' : 'after'
}

export function useDnd() {
  const builder = useBuilderStore()

  /**
   * Call from `dragover`. Returns true (and prevents default so drop can fire)
   * when the drag matches our protocol.
   */
  function accept(e: DragEvent): boolean {
    if (!hasDndPayload(e)) return false
    e.preventDefault()
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = e.dataTransfer.types.includes(MOVE_ELEMENT_MIME)
        ? 'move'
        : 'copy'
    }
    return true
  }

  /**
   * Call from `drop`. Inserts a new element or moves an existing one into
   * (parentId, index). Returns true when the payload was handled.
   */
  function performDrop(e: DragEvent, parentId: string | null, index: number): boolean {
    const payload = readDndPayload(e)
    if (!payload) return false
    e.preventDefault()
    e.stopPropagation()
    if (payload.kind === 'new') {
      builder.addElement(payload.value, parentId, index)
    } else {
      builder.moveElement(payload.value, parentId, index)
    }
    return true
  }

  return { accept, performDrop }
}
