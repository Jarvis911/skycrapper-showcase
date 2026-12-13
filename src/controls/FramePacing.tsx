import { useEffect } from 'react'
import { useThree, addAfterEffect } from '@react-three/fiber'

// On software WebGL wait for a completed frame before queuing another.
export function FramePacing() {
  const { gl, invalidate } = useThree()
  useEffect(() => {
    const ctx = gl.getContext() as WebGL2RenderingContext
    let sync: WebGLSync | null = null,
      raf = 0
    function poll() {
      if (sync && ctx.clientWaitSync(sync, 0, 0) === ctx.TIMEOUT_EXPIRED) {
        raf = requestAnimationFrame(poll)
        return
      }
      if (sync) ctx.deleteSync(sync)
      sync = null
      invalidate()
    }
    const stop = addAfterEffect(() => {
      if (sync) return
      sync = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0)
      ctx.flush()
      raf = requestAnimationFrame(poll)
    })
    invalidate()
    return () => {
      stop()
      cancelAnimationFrame(raf)
      if (sync) ctx.deleteSync(sync)
    }
  }, [gl, invalidate])
  return null
}
