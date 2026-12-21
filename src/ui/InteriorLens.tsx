import { useEffect, useRef } from 'react'
import * as THREE from 'three'

// Project the portrait onto an estimated depth surface. A limited camera baseline
// avoids exposing surfaces behind the foreground subjects. The native images
// remain underneath the canvas for reduced motion, print and fallback.
export function InteriorLens({
  photo,
  depth,
  pivot,
  empty,
  split,
}: {
  photo: string
  depth: string
  pivot: number
  empty: string
  split: number
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const slider = useRef(split)
  slider.current = split
  useEffect(() => {
    const el = canvas.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches || !matchMedia('(hover: hover)').matches) return
    const context = el.getContext('webgl2', { alpha: true, antialias: true })
    if (!context) return
    const renderer = new THREE.WebGLRenderer({ canvas: el, context, alpha: true })
    const loader = new THREE.TextureLoader()
    const geometry = new THREE.PlaneGeometry(1, 1, 190, 320)
    const scene = new THREE.Scene()
    const camera = new THREE.Camera()
    let disposed = false,
      frame = 0,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      loaded = false
    const uniforms = {
      base: { value: loader.load(photo, ready) },
      mapZ: { value: loader.load(depth, ready) },
      bare: { value: loader.load(empty, ready) },
      divider: { value: 0 },
      eye: { value: new THREE.Vector2() },
      crop: { value: new THREE.Vector2() },
      pivot: { value: pivot },
    }
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        uniform sampler2D mapZ;
        uniform vec2 eye, crop;
        uniform float pivot;
        varying vec2 tex;
        void main(){
          tex=uv;
          float z=1./(.25+.75*textureLod(mapZ,uv,3.).r);
          vec2 center=vec2(.5,1.-pivot);
          vec2 world=(uv-center)*z;
          vec2 ndc=((world-eye)/z+eye*.41+(center-.5)/crop)*crop;
          gl_Position=vec4(ndc*2.*z,0.03*z-.15,z);
        }`,
      fragmentShader: `
        uniform sampler2D base, bare;
        uniform float divider;
        varying vec2 tex;
        void main() {
          gl_FragColor=gl_FragCoord.x>divider?texture2D(bare,tex):texture2D(base,tex);
        }`,
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.frustumCulled = false
    scene.add(mesh)
    function render() {
      frame = 0
      if (disposed || !loaded) return
      x += (tx - x) * 0.11
      y += (ty - y) * 0.11
      const ratio = el.clientWidth / el.clientHeight / (941 / 1672)
      uniforms.crop.value.set(Math.max(1, 1 / ratio) * 1.035, Math.max(1, ratio) * 1.035)
      uniforms.eye.value.set(x * 0.019, y * 0.012)
      uniforms.divider.value = (el.width * slider.current) / 100
      renderer.render(scene, camera)
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.002) frame = requestAnimationFrame(render)
    }
    function update() {
      if (!frame) frame = requestAnimationFrame(render)
    }
    function ready() {
      if (disposed || ![uniforms.base, uniforms.bare, uniforms.mapZ].every((u) => u.value.image)) return
      loaded = true
      update()
    }
    function move(e: PointerEvent) {
      tx = (2 * e.clientX) / innerWidth - 1
      ty = 1 - (2 * e.clientY) / innerHeight
      update()
    }
    function resize() {
      renderer.setSize(el.clientWidth, el.clientHeight, false)
      update()
    }
    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', move)
    el.addEventListener('reveal', update)
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('resize', resize)
      el.removeEventListener('reveal', update)
      for (const t of [uniforms.base, uniforms.bare, uniforms.mapZ]) t.value.dispose()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    }
  }, [photo, depth, pivot, empty])
  useEffect(() => {
    canvas.current?.dispatchEvent(new Event('reveal'))
  }, [split])
  return <canvas ref={canvas} aria-hidden="true" />
}
