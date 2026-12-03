import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'

/**
 * Real-time 3D hologram singer (three.js).
 * The performer is a rig of body parts (hips → torso → head / arms → elbows), each rendered as a cloud of
 * points sampled from its surface. A custom shader adds a height gradient, scanlines, a sweeping scan band,
 * per-point shimmer, beat pulse and horizontal glitch tears. A projector beam, floor rings and rising dust
 * complete the volumetric stage. Pauses when off-screen; renders one still frame for reduced motion.
 */
export default function Hologram3D({
  className = '',
  top = '#9aece6',
  bottom = '#ff4fd8',
  bpm = 100,
  still = false,
}: {
  className?: string
  top?: string
  bottom?: string
  bpm?: number
  still?: boolean
}) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    el.appendChild(renderer.domElement)
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 0.8, 0.1, 50)
    camera.position.set(0, 1.15, 5.4)
    camera.lookAt(0, 0.98, 0)

    const disposables: { dispose: () => void }[] = []
    const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x)

    // ---------- Hologram point material (shared by every body part) ----------
    const uniforms = {
      uTime: { value: 0 },
      uBeat: { value: 0 },
      uGlitch: { value: 0 },
      uSize: { value: 19 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uTop: { value: new THREE.Color(top) },
      uBottom: { value: new THREE.Color(bottom) },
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
            // Horizontal glitch tears: random bands of the figure slide sideways.
            float row = floor(world.y * 22.0);
            float tear = step(0.93 - uGlitch * 0.25, hash(row + floor(uTime * 9.0)));
            world.x += tear * (hash(row * 3.1 + floor(uTime * 20.0)) - 0.5) * (0.05 + uGlitch * 0.25);
            // Shimmer
            vec3 j = vec3(hash(aRand * 91.0), hash(aRand * 37.0), hash(aRand * 13.0)) - 0.5;
            world.xyz += j * (0.006 + uBeat * 0.01) * sin(uTime * 6.0 + aRand * 40.0);
            vec4 mv = viewMatrix * world;
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uSize * uPixelRatio * (0.55 + aRand * 0.9) * (1.0 + uBeat * 0.35) / -mv.z;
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
            col += sweep * 0.9 + uBeat * 0.15;
            gl_FragColor = vec4(col, soft * (lines * flicker * 0.5 + sweep * 0.8));
          }`,
      }),
    )

    // Sample N points from a geometry's surface into a Points object (positioned within its parent group).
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

    // ---------- Rig ----------
    const root = new THREE.Group()
    scene.add(root)

    // Dress (flared, open cylinder) + legs hint under it
    const dress = sampled(new THREE.CylinderGeometry(0.2, 0.56, 0.95, 64, 16, true), 3200, [0, 0.5, 0])
    root.add(dress)

    const hips = new THREE.Group()
    hips.position.y = 0.95
    root.add(hips)
    hips.add(sampled(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 40, 8), 1400, [0, 0.25, 0])) // torso
    hips.add(sampled(new THREE.SphereGeometry(0.21, 24, 12, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.3), 500, [0, 0.42, 0])) // shoulders
    hips.add(sampled(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 16), 120, [0, 0.58, 0])) // neck

    const head = new THREE.Group()
    head.position.y = 0.62
    hips.add(head)
    head.add(sampled(new THREE.SphereGeometry(0.15, 32, 24), 900, [0, 0.15, 0]))
    head.add(sampled(new THREE.SphereGeometry(0.175, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), 900, [0, 0.17, -0.02])) // hair cap
    head.add(sampled(new THREE.CylinderGeometry(0.17, 0.09, 0.55, 32, 8, true), 1100, [0, -0.08, -0.07], [0.12, 0, 0])) // long hair

    const arm = (side: 1 | -1) => {
      const shoulder = new THREE.Group()
      shoulder.position.set(0.21 * side, 0.43, 0)
      hips.add(shoulder)
      shoulder.add(sampled(new THREE.CylinderGeometry(0.045, 0.04, 0.32, 16, 4), 380, [0, -0.16, 0]))
      const elbow = new THREE.Group()
      elbow.position.y = -0.32
      shoulder.add(elbow)
      elbow.add(sampled(new THREE.CylinderGeometry(0.04, 0.033, 0.29, 16, 4), 330, [0, -0.145, 0]))
      elbow.add(sampled(new THREE.SphereGeometry(0.048, 16, 12), 140, [0, -0.31, 0]))
      return { shoulder, elbow }
    }
    const left = arm(-1)
    const right = arm(1)
    // Microphone in the right hand
    right.elbow.add(sampled(new THREE.CylinderGeometry(0.018, 0.013, 0.16, 12), 120, [0, -0.38, 0.02]))
    right.elbow.add(sampled(new THREE.SphereGeometry(0.038, 16, 12), 160, [0, -0.47, 0.02]))

    // ---------- Stage: projector beam, rings, dust ----------
    const beamMat = track(
      new THREE.ShaderMaterial({
        uniforms: { uTime: uniforms.uTime, uTop: uniforms.uTop },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float uTime; uniform vec3 uTop; varying vec2 vUv;
          void main(){
            float a = pow(1.0 - vUv.y, 2.2) * 0.22;
            a *= 0.7 + 0.3 * sin(vUv.x * 60.0 + uTime * 2.0);
            gl_FragColor = vec4(uTop, a);
          }`,
      }),
    )
    const beam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 0.55, 2.4, 64, 1, true)), beamMat)
    beam.position.y = 1.2
    scene.add(beam)

    const ringGeo = track(new THREE.RingGeometry(0.58, 0.6, 96))
    const rings = [0, 1, 2].map((i) => {
      const m = track(new THREE.MeshBasicMaterial({ color: i ? bottom : top, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))
      const r = new THREE.Mesh(ringGeo, m)
      r.rotation.x = -Math.PI / 2
      r.position.y = 0.002 + i * 0.001
      scene.add(r)
      return r
    })
    const disc = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.6, 64)),
      track(new THREE.MeshBasicMaterial({ color: top, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })),
    )
    disc.rotation.x = -Math.PI / 2
    scene.add(disc)

    const DUST = 260
    const dustPos = new Float32Array(DUST * 3)
    const dustSpeed = new Float32Array(DUST)
    for (let i = 0; i < DUST; i++) {
      const a = Math.random() * Math.PI * 2
      const rad = Math.sqrt(Math.random()) * 0.75
      dustPos.set([Math.cos(a) * rad, Math.random() * 2.4, Math.sin(a) * rad], i * 3)
      dustSpeed[i] = 0.15 + Math.random() * 0.35
    }
    const dustGeo = track(new THREE.BufferGeometry())
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
    const dust = new THREE.Points(
      dustGeo,
      track(new THREE.PointsMaterial({ color: top, size: 0.018, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })),
    )
    scene.add(dust)

    // ---------- Sizing ----------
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

    // ---------- Animation ----------
    let glitchUntil = 0
    let nextGlitch = 2.5
    const pose = (t: number) => {
      const beat = (t * bpm) / 60
      uniforms.uTime.value = t
      uniforms.uBeat.value = Math.pow(1 - (beat % 1), 4)
      if (t > nextGlitch) {
        glitchUntil = t + 0.14
        nextGlitch = t + 2.5 + Math.random() * 3
        root.position.x = (Math.random() - 0.5) * 0.06
      }
      const g = t < glitchUntil
      uniforms.uGlitch.value = g ? 1 : 0
      if (!g) root.position.x = 0

      const sway = Math.sin(t * 2.1)
      root.rotation.y = Math.sin(t * 0.45) * 0.5
      hips.rotation.z = sway * 0.06
      hips.position.x = sway * 0.025
      dress.scale.set(1 + sway * 0.03, 1, 1 - sway * 0.02)
      head.rotation.z = Math.sin(t * 2.1 + 1) * 0.12
      head.rotation.x = 0.08 + Math.sin(t * 4.2) * 0.05
      // Left arm: reaches out and up to the crowd, elbow follows
      const reach = (Math.sin(t * 1.3) + 1) / 2
      left.shoulder.rotation.z = -(0.35 + reach * 1.9)
      left.shoulder.rotation.x = -0.25 * reach
      left.elbow.rotation.z = -(0.15 + (1 - reach) * 0.5)
      // Right arm: mic at the mouth
      right.shoulder.rotation.x = -1.15 + Math.sin(t * 4.2) * 0.04
      right.shoulder.rotation.z = 0.32
      right.elbow.rotation.x = -1.95
      right.elbow.rotation.z = -0.35
      // Stage
      rings.forEach((r, i) => {
        const k = ((t * 0.5 + i / 3) % 1)
        r.scale.setScalar(1 + k * 0.9)
        ;(r.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.6
      })
      const p = dustGeo.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < DUST; i++) {
        let y = p.getY(i) + dustSpeed[i] * 0.008
        if (y > 2.4) y = 0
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
  }, [top, bottom, bpm, still])

  return <div ref={host} className={className} aria-label="3D hologram singer performing" role="img" />
}
