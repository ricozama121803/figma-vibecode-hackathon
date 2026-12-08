import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import { DEFAULT_PERFORMER, DEFAULT_STAGE, type PerformerConfig, type StageConfig } from '../lib/holoState'

/**
 * Real-time 3D customizable hologram stage + performer (three.js).
 * Supports customizable stage environments, sweeping lasers, floor styles (rings/grid/hex),
 * particle styles (dust/embers/stars/matrix), 3 performer personas with lip-sync & choreography modes,
 * audience-controlled lighting pulses, and cheer/audio reactivity.
 */
export default function Hologram3D({
  className = '',
  top,
  bottom,
  bpm,
  still = false,
  stage = DEFAULT_STAGE,
  performer = DEFAULT_PERFORMER,
  audienceColor = null,
  cheerLevel = 0,
  audioLevel = 0,
}: {
  className?: string
  top?: string
  bottom?: string
  bpm?: number
  still?: boolean
  stage?: StageConfig
  performer?: PerformerConfig
  audienceColor?: string | null
  cheerLevel?: number
  audioLevel?: number
}) {
  const host = useRef<HTMLDivElement>(null)
  const liveProps = useRef({ audienceColor, cheerLevel, audioLevel })
  useEffect(() => {
    liveProps.current = { audienceColor, cheerLevel, audioLevel }
  }, [audienceColor, cheerLevel, audioLevel])

  const effectiveTop = top ?? stage.topColor
  const effectiveBottom = bottom ?? stage.bottomColor
  const effectiveBpm = bpm ?? stage.bpm

  useEffect(() => {
    const el = host.current
    if (!el) return

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    el.appendChild(renderer.domElement)
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 0.8, 0.1, 50)
    camera.position.set(0, 1.2, 5.5)
    camera.lookAt(0, 0.98, 0)

    const disposables: { dispose: () => void }[] = []
    const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x)

    const baseTop = new THREE.Color(effectiveTop)
    const baseBottom = new THREE.Color(effectiveBottom)

    const uniforms = {
      uTime: { value: 0 },
      uBeat: { value: 0 },
      uGlitch: { value: 0 },
      uSize: { value: 19 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uTop: { value: baseTop.clone() },
      uBottom: { value: baseBottom.clone() },
    }
    const pointMat = track(
      new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          uniform float uTime, uBeat, uGlitch, uSize, uPixelRatio;
          attribute float aRand;
          varying float vY;
          varying float vRand;
          float hash(float n) { return fract(sin(n) * 43758.5453); }
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            float row = floor(world.y * 22.0);
            float tear = step(0.93 - uGlitch * 0.25, hash(row + floor(uTime * 9.0)));
            world.x += tear * (hash(row * 3.1 + floor(uTime * 20.0)) - 0.5) * (0.05 + uGlitch * 0.25);
            vec3 j = vec3(hash(aRand * 91.0), hash(aRand * 37.0), hash(aRand * 13.0)) - 0.5;
            world.xyz += j * (0.006 + uBeat * 0.012) * sin(uTime * 6.0 + aRand * 40.0);
            vec4 mv = viewMatrix * world;
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uSize * uPixelRatio * (0.55 + aRand * 0.9) * (1.0 + uBeat * 0.4) / -mv.z;
            vY = world.y;
            vRand = aRand;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime, uBeat;
          uniform vec3 uTop, uBottom;
          varying float vY;
          varying float vRand;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.0, d);
            vec3 col = mix(uBottom, uTop, smoothstep(0.1, 1.75, vY));
            float lines = 0.55 + 0.45 * step(0.5, fract(vY * 46.0 - uTime * 0.6));
            float sweep = smoothstep(0.07, 0.0, abs(vY - mod(uTime * 0.7, 2.6) + 0.2));
            float flicker = 0.75 + 0.25 * sin(uTime * 3.0 + vRand * 30.0);
            col += sweep * 0.9 + uBeat * 0.18;
            gl_FragColor = vec4(col, soft * (lines * flicker * 0.5 + sweep * 0.8));
          }`,
      }),
    )

    const sampled = (geo: THREE.BufferGeometry, count: number, pos: [number, number, number] = [0, 0, 0], rot: [number, number, number] = [0, 0, 0]) => {
      geo.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...pos)
      const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build()
      const p = new Float32Array(count * 3)
      const r = new Float32Array(count)
      const v = new THREE.Vector3()
      for (let i = 0; i < count; i++) {
        sampler.sample(v)
        p.set([v.x, v.y, v.z], i * 3)
        r[i] = Math.random()
      }
      geo.dispose()
      const g = track(new THREE.BufferGeometry())
      g.setAttribute('position', new THREE.BufferAttribute(p, 3))
      g.setAttribute('aRand', new THREE.BufferAttribute(r, 1))
      return new THREE.Points(g, pointMat)
    }

    // ---------- Performer Rig (customizable by persona) ----------
    const root = new THREE.Group()
    scene.add(root)

    const lowerBody = new THREE.Group()
    root.add(lowerBody)
    if (performer.persona === 'kairo') {
      lowerBody.add(sampled(new THREE.CylinderGeometry(0.12, 0.14, 0.9, 24, 8), 1100, [-0.1, 0.46, 0]))
      lowerBody.add(sampled(new THREE.CylinderGeometry(0.12, 0.14, 0.9, 24, 8), 1100, [0.1, 0.46, 0]))
      lowerBody.add(sampled(new THREE.CylinderGeometry(0.24, 0.3, 0.35, 32, 6, true), 900, [0, 0.85, 0]))
    } else if (performer.persona === 'vega') {
      lowerBody.add(sampled(new THREE.CylinderGeometry(0.15, 0.22, 0.95, 48, 12, true), 2200, [0, 0.48, 0]))
      lowerBody.add(sampled(new THREE.TorusGeometry(0.45, 0.015, 12, 64), 600, [0, 0.72, 0], [1.2, 0.2, 0]))
    } else {
      lowerBody.add(sampled(new THREE.CylinderGeometry(0.2, 0.56, 0.95, 64, 16, true), 3100, [0, 0.5, 0]))
    }

    const hips = new THREE.Group()
    hips.position.y = 0.95
    root.add(hips)
    hips.add(sampled(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 40, 8), 1350, [0, 0.25, 0]))
    hips.add(sampled(new THREE.SphereGeometry(performer.persona === 'kairo' ? 0.24 : 0.21, 24, 12, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.3), 500, [0, 0.42, 0]))
    hips.add(sampled(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 16), 120, [0, 0.58, 0]))

    const head = new THREE.Group()
    head.position.y = 0.62
    hips.add(head)
    head.add(sampled(new THREE.SphereGeometry(0.15, 32, 24), 850, [0, 0.15, 0]))
    if (performer.persona === 'kairo') {
      head.add(sampled(new THREE.BoxGeometry(0.24, 0.06, 0.1), 240, [0, 0.16, 0.11]))
      head.add(sampled(new THREE.ConeGeometry(0.16, 0.28, 12), 550, [0, 0.34, -0.02], [-0.2, 0, 0]))
    } else if (performer.persona === 'vega') {
      head.add(sampled(new THREE.SphereGeometry(0.09, 20, 14), 300, [0, 0.33, -0.04]))
      head.add(sampled(new THREE.TorusGeometry(0.24, 0.012, 10, 48), 420, [0, 0.32, 0], [Math.PI / 2 - 0.15, 0, 0]))
    } else {
      head.add(sampled(new THREE.SphereGeometry(0.175, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), 850, [0, 0.17, -0.02]))
      head.add(sampled(new THREE.CylinderGeometry(0.17, 0.09, 0.55, 32, 8, true), 1050, [0, -0.08, -0.07], [0.12, 0, 0]))
    }

    const mouth = sampled(new THREE.TorusGeometry(0.032, 0.008, 8, 24), 90, [0, 0.09, 0.145])
    head.add(mouth)

    const arm = (side: 1 | -1) => {
      const shoulder = new THREE.Group()
      shoulder.position.set(0.21 * side, 0.43, 0)
      hips.add(shoulder)
      shoulder.add(sampled(new THREE.CylinderGeometry(0.045, 0.04, 0.32, 16, 4), 360, [0, -0.16, 0]))
      const elbow = new THREE.Group()
      elbow.position.y = -0.32
      shoulder.add(elbow)
      elbow.add(sampled(new THREE.CylinderGeometry(0.04, 0.033, 0.29, 16, 4), 310, [0, -0.145, 0]))
      elbow.add(sampled(new THREE.SphereGeometry(0.048, 16, 12), 140, [0, -0.31, 0]))
      return { shoulder, elbow }
    }
    const left = arm(-1)
    const right = arm(1)
    right.elbow.add(sampled(new THREE.CylinderGeometry(0.018, 0.013, 0.16, 12), 120, [0, -0.38, 0.02]))
    const micHead = sampled(new THREE.SphereGeometry(0.038, 16, 12), 160, [0, -0.47, 0.02])
    right.elbow.add(micHead)

    // ---------- Customizable Stage: projector beam, lasers, floor, particles ----------
    const beamMat = track(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: uniforms.uTime,
          uTop: uniforms.uTop,
          uIntensity: { value: stage.beamIntensity },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float uTime, uIntensity; uniform vec3 uTop; varying vec2 vUv;
          void main(){
            float a = pow(1.0 - vUv.y, 2.2) * 0.24 * uIntensity;
            a *= 0.7 + 0.3 * sin(vUv.x * 60.0 + uTime * 2.0);
            gl_FragColor = vec4(uTop, a);
          }`,
      }),
    )
    const beam = new THREE.Mesh(track(new THREE.CylinderGeometry(1.0, 0.55, 2.45, 64, 1, true)), beamMat)
    beam.position.y = 1.22
    scene.add(beam)

    const lasers: { mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }[] = []
    if (stage.laserEnabled) {
      const laserGeo = track(new THREE.CylinderGeometry(0.008, 0.028, 3.6, 8, 1, true))
      laserGeo.translate(0, -1.8, 0)
      const count = Math.max(2, Math.min(10, stage.laserCount))
      for (let i = 0; i < count; i++) {
        const mat = track(
          new THREE.MeshBasicMaterial({
            color: stage.laserColor,
            transparent: true,
            opacity: 0.42,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        )
        const mesh = new THREE.Mesh(laserGeo, mat)
        const angle = (i / count) * Math.PI - Math.PI / 2
        mesh.position.set(Math.sin(angle) * 1.15, 2.55, -0.35)
        scene.add(mesh)
        lasers.push({ mesh, baseX: Math.sin(angle) * 0.45, baseZ: (i % 2 === 0 ? 1 : -1) * 0.35, phase: i * 0.85 })
      }
    }

    const ringGeo = track(new THREE.RingGeometry(0.58, 0.605, stage.floorStyle === 'hex' ? 6 : 96))
    const rings = [0, 1, 2].map((i) => {
      const m = track(
        new THREE.MeshBasicMaterial({
          color: i ? effectiveBottom : effectiveTop,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      )
      const r = new THREE.Mesh(ringGeo, m)
      r.rotation.x = -Math.PI / 2
      r.position.y = 0.002 + i * 0.001
      scene.add(r)
      return r
    })

    if (stage.floorStyle === 'grid') {
      const grid = new THREE.GridHelper(3.4, 14, new THREE.Color(effectiveTop), new THREE.Color(effectiveBottom))
      grid.position.y = 0.001
      ;(grid.material as THREE.Material).transparent = true
      ;(grid.material as THREE.Material).opacity = 0.25
      track(grid.geometry)
      track(grid.material as THREE.Material)
      scene.add(grid)
    }

    const disc = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.62, stage.floorStyle === 'hex' ? 6 : 64)),
      track(new THREE.MeshBasicMaterial({ color: effectiveTop, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })),
    )
    disc.rotation.x = -Math.PI / 2
    scene.add(disc)

    const DUST = Math.round(240 * Math.max(0.4, Math.min(1.6, stage.particleDensity)))
    const dustPos = new Float32Array(DUST * 3)
    const dustSpeed = new Float32Array(DUST)
    for (let i = 0; i < DUST; i++) {
      const a = Math.random() * Math.PI * 2
      const rad = Math.sqrt(Math.random()) * 1.05
      dustPos.set([Math.cos(a) * rad, Math.random() * 2.5, Math.sin(a) * rad], i * 3)
      dustSpeed[i] = (stage.particleStyle === 'embers' ? 0.35 : stage.particleStyle === 'matrix' ? -0.4 : 0.16) + Math.random() * 0.32
    }
    const dustGeo = track(new THREE.BufferGeometry())
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
    const dustColor = stage.particleStyle === 'embers' ? '#ffd36e' : stage.particleStyle === 'matrix' ? '#d7ff54' : effectiveTop
    const dust = new THREE.Points(
      dustGeo,
      track(
        new THREE.PointsMaterial({
          color: dustColor,
          size: stage.particleStyle === 'stars' ? 0.026 : 0.019,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    scene.add(dust)

    const resize = () => {
      const w = el.clientWidth || 1
      const h = el.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)

    let glitchUntil = 0
    let nextGlitch = 2.2
    const pulseCol = new THREE.Color()

    const pose = (t: number) => {
      const { audienceColor: ac, cheerLevel: cl, audioLevel: al } = liveProps.current
      const beat = (t * effectiveBpm) / 60
      const baseBeat = Math.pow(1 - (beat % 1), 4)
      const audioBoost = stage.audioReactive ? al * 0.85 : 0
      const cheerBoost = (cl / 100) * 0.45
      const energy = performer.energy

      uniforms.uTime.value = t
      uniforms.uBeat.value = Math.min(1.5, baseBeat + audioBoost + cheerBoost)

      if (ac) {
        pulseCol.set(ac)
        uniforms.uTop.value.copy(baseTop).lerp(pulseCol, 0.75)
        uniforms.uBottom.value.copy(baseBottom).lerp(pulseCol, 0.45)
        beamMat.uniforms.uIntensity.value = Math.min(1.5, stage.beamIntensity * 1.4)
      } else {
        uniforms.uTop.value.copy(baseTop)
        uniforms.uBottom.value.copy(baseBottom)
        beamMat.uniforms.uIntensity.value = stage.beamIntensity * (1 + cheerBoost)
      }

      if (t > nextGlitch && stage.glitchLevel > 0.05) {
        glitchUntil = t + 0.12 + stage.glitchLevel * 0.08
        nextGlitch = t + Math.max(0.6, 3.2 - stage.glitchLevel * 2.2) + Math.random() * 2.2
        root.position.x = (Math.random() - 0.5) * 0.06 * stage.glitchLevel
      }
      const g = t < glitchUntil
      uniforms.uGlitch.value = g ? Math.min(1.4, 0.5 + stage.glitchLevel) : 0
      if (!g) root.position.x = 0

      const sway = Math.sin(t * (2.1 * energy))
      const mode = performer.mode
      root.position.y = mode === 'levitate' ? 0.14 + Math.sin(t * 2.2) * 0.08 : mode === 'encore' ? Math.abs(Math.sin(beat * Math.PI)) * 0.06 : 0
      root.rotation.y = mode === 'encore' ? Math.sin(t * 0.9) * 0.85 : Math.sin(t * 0.45) * 0.5
      hips.rotation.z = sway * (mode === 'hype' ? 0.11 : 0.06)
      hips.position.x = sway * 0.025
      lowerBody.scale.set(1 + sway * 0.03, 1, 1 - sway * 0.02)

      head.rotation.z = Math.sin(t * 2.1 + 1) * 0.12
      head.rotation.x = (mode === 'hype' ? 0.15 : 0.06) + Math.sin(t * 4.2) * (0.05 + cheerBoost * 0.1)

      if (performer.lipSync) {
        const syllable = Math.max(0.15, Math.abs(Math.sin(t * 9.5)) * (0.6 + baseBeat * 0.7 + al))
        mouth.scale.set(1 + syllable * 0.25, 0.45 + syllable * 1.4, 1)
      } else {
        mouth.scale.set(1, 0.5, 1)
      }
      micHead.scale.setScalar(1 + baseBeat * 0.25 + al * 0.3)

      const reach = (Math.sin(t * (mode === 'hype' ? 3.2 : 1.3)) + 1) / 2
      if (mode === 'riff') {
        left.shoulder.rotation.z = -1.1 + Math.sin(t * 8) * 0.22
        left.shoulder.rotation.x = -0.6
        left.elbow.rotation.z = -0.8
        right.shoulder.rotation.x = -0.75 + Math.cos(t * 8) * 0.18
        right.shoulder.rotation.z = 0.5
        right.elbow.rotation.x = -1.2
      } else if (mode === 'levitate') {
        left.shoulder.rotation.z = -1.35 - Math.sin(t * 1.5) * 0.2
        left.shoulder.rotation.x = -0.15
        left.elbow.rotation.z = -0.25
        right.shoulder.rotation.z = 1.35 + Math.sin(t * 1.5) * 0.2
        right.shoulder.rotation.x = -0.15
        right.elbow.rotation.x = -0.25
        right.elbow.rotation.z = 0.25
      } else {
        left.shoulder.rotation.z = -(0.35 + reach * (mode === 'hype' || mode === 'encore' ? 2.2 : 1.9))
        left.shoulder.rotation.x = -0.25 * reach
        left.elbow.rotation.z = -(0.15 + (1 - reach) * 0.5)
        right.shoulder.rotation.x = -1.15 + Math.sin(t * 4.2) * 0.06
        right.shoulder.rotation.z = 0.32
        right.elbow.rotation.x = -1.95
        right.elbow.rotation.z = -0.35
      }

      lasers.forEach((l) => {
        l.mesh.rotation.z = l.baseX + Math.sin(t * (1.2 + cheerBoost) + l.phase) * 0.42
        l.mesh.rotation.x = l.baseZ + Math.cos(t * 0.9 + l.phase) * 0.28
        const mat = l.mesh.material as THREE.MeshBasicMaterial
        mat.opacity = 0.22 + baseBeat * 0.35 + cheerBoost * 0.35
        if (ac) mat.color.set(ac)
        else mat.color.set(stage.laserColor)
      })

      rings.forEach((r, i) => {
        const k = (t * (0.5 + cheerBoost * 0.4) + i / 3) % 1
        r.scale.setScalar(1 + k * (0.95 + baseBeat * 0.25))
        ;(r.material as THREE.MeshBasicMaterial).opacity = (1 - k) * (0.55 + cheerBoost * 0.35)
      })

      const p = dustGeo.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < DUST; i++) {
        let y = p.getY(i) + dustSpeed[i] * 0.008 * (1 + cheerBoost)
        if (y > 2.5) y = 0
        if (y < 0) y = 2.5
        p.setY(i, y)
      }
      p.needsUpdate = true
    }

    let raf = 0
    let visible = true
    const start = performance.now()
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!visible) return
      pose((performance.now() - start) / 1000)
      renderer.render(scene, camera)
    }
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(el)

    if (still) {
      pose(1.2)
      uniforms.uGlitch.value = 0
      renderer.render(scene, camera)
    } else {
      loop()
    }

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [effectiveTop, effectiveBottom, effectiveBpm, still, stage, performer])

  return <div ref={host} className={className} aria-label="3D hologram performer and customizable stage" role="img" />
}
