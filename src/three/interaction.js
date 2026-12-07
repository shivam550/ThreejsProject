// Tiny shared mutable state for pointer interaction (kept out of React to avoid re-renders).
export const interaction = {
  dragging: false,
  lastDragDistance: 0,
}
