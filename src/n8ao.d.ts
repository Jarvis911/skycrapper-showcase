declare module 'n8ao' {
  import { Pass } from 'postprocessing'
  import type { Camera, Scene } from 'three'

  export class N8AOPostPass extends Pass {
    constructor(scene: Scene, camera: Camera)
    configuration: {
      aoRadius: number
      intensity: number
      halfRes: boolean
      gammaCorrection: boolean
    }
    setQualityMode(mode: 'Performance' | 'Low' | 'Medium' | 'High' | 'Ultra'): void
  }
}
