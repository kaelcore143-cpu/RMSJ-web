export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Con el dedo, arrastrar compite con el scroll: allí los registros se mueven al tocarlos. */
export const canDrag = () => window.matchMedia('(pointer: fine)').matches

export function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(gl)
  } catch {
    return false
  }
}
