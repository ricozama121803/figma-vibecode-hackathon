import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import { avatarPaletteById, type AvatarConfig } from '../lib/holoState'

/**
 * Interactive 3D Hologram Avatar previewer (three.js) for the Avatar Customizer & Studio.
 * Renders the user's chosen hairstyle, outfit, accessory, palette, and dance animation as a glowing point-cloud rig.
 */
export default function Avatar3D({
  avatar,
  className = '',
  still = false,
}: {
  avatar: AvatarConfig
  className?: string
  still?: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  const yawOffset = useRef(0)

  useEffect(() => {
    const el = host.current
    if (!el) return

    const pal = avatarPaletteById(avatar.paletteId)
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    el.appendChild(renderer.domElement)
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;cursor:grab'

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 0.8, 0.1, 30)
    camera.position.set(0, 1.05, 4.4)
    camera.lookAt(0, 0.95, 0)

    const disposables: { dispose: () => void }[] = []
    const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x)

    const uniforms = {
      uTime: { value: 0 },
      uSize: { value: 18 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uTop: { value: new THREE.Color(pal.top) },
      uBottom: { value: new THREE.Color(pal.bottom) },
    }
    const mat = track(
      new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          uniform float uTime, uSize, uPixelRatio;
          attribute float aRand;
          varying float vY, vRand;
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vec4 mv = viewMatrix * world;
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uSize * uPixelRatio * (0.65 + aRand * 0.75) / -mv.z;
            vY = world.y;
            vRand = aRand;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uTop, uBottom;
          varying float vY, vRand;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.0, d);
            vec3 col = mix(uBottom, uTop, smoothstep(0.1, 1.7, vY));
            float scan = 0.65 + 0.35 * step(0.5, fract(vY * 44.0 - uTime * 0.8));
            gl_FragColor = vec4(col, soft * scan * (0.7 + 0.3 * sin(uTime * 3.0 + vRand * 20.0)));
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
      return new THREE.Points(g, mat)
    }

    const root = new THREE.Group()
    scene.add(root)

    // Outfit lower body
    if (avatar.outfit === 'gown') {
      root.add(sampled(new THREE.CylinderGeometry(0.19, 0.5, 0.88, 48, 12, true), 2000, [0, 0.48, 0]))
    } else if (avatar.outfit === 'armor') {
      root.add(sampled(new THREE.CylinderGeometry(0.12, 0.14, 0.85, 20, 8), 800, [-0.11, 0.44, 0]))
      root.add(sampled(new THREE.CylinderGeometry(0.12, 0.14, 0.85, 20, 8), 800, [0.11, 0.44, 0]))
      root.add(sampled(new THREE.BoxGeometry(0.46, 0.2, 0.25), 700, [0, 0.85, 0]))
    } else {
      root.add(sampled(new THREE.CylinderGeometry(0.11, 0.13, 0.86, 24, 8), 750, [-0.1, 0.45, 0]))
      root.add(sampled(new THREE.CylinderGeometry(0.11, 0.13, 0.86, 24, 8), 750, [0.1, 0.45, 0]))
    }

    const body = new THREE.Group()
    body.position.y = 0.92
    root.add(body)

    const torsoWidth = avatar.outfit === 'hoodie' || avatar.outfit === 'jacket' ? 0.23 : 0.18
    body.add(sampled(new THREE.CylinderGeometry(torsoWidth, 0.2, 0.52, 32, 8), 1100, [0, 0.25, 0]))
    if (avatar.outfit === 'armor') {
      body.add(sampled(new THREE.ConeGeometry(0.14, 0.22, 8), 260, [-0.26, 0.47, 0], [0, 0, 0.7]))
      body.add(sampled(new THREE.ConeGeometry(0.14, 0.22, 8), 260, [0.26, 0.47, 0], [0, 0, -0.7]))
    }

    const head = new THREE.Group()
    head.position.y = 0.62
    body.add(head)
    head.add(sampled(new THREE.SphereGeometry(0.155, 28, 20), 750, [0, 0.14, 0]))

    // Hairstyles
    if (avatar.hair === 'long') {
      head.add(sampled(new THREE.CylinderGeometry(0.175, 0.1, 0.52, 28, 6, true), 900, [0, -0.06, -0.06], [0.1, 0, 0]))
    } else if (avatar.hair === 'bob') {
      head.add(sampled(new THREE.SphereGeometry(0.185, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), 780, [0, 0.15, -0.02]))
    } else if (avatar.hair === 'bun') {
      head.add(sampled(new THREE.SphereGeometry(0.085, 18, 12), 320, [0, 0.34, -0.04]))
    } else if (avatar.hair === 'spiky') {
      head.add(sampled(new THREE.ConeGeometry(0.16, 0.28, 10), 480, [0, 0.34, 0]))
    } else if (avatar.hair === 'twintails') {
      head.add(sampled(new THREE.CylinderGeometry(0.06, 0.03, 0.45, 14, 4), 320, [-0.2, -0.02, -0.03], [0, 0, -0.2]))
      head.add(sampled(new THREE.CylinderGeometry(0.06, 0.03, 0.45, 14, 4), 320, [0.2, -0.02, -0.03], [0, 0, 0.2]))
    }

    // Accessories
    if (avatar.accessory === 'visor') {
      head.add(sampled(new THREE.BoxGeometry(0.24, 0.055, 0.08), 240, [0, 0.15, 0.12]))
    } else if (avatar.accessory === 'halo') {
      head.add(sampled(new THREE.TorusGeometry(0.24, 0.015, 10, 48), 360, [0, 0.35, 0], [Math.PI / 2 - 0.15, 0, 0]))
    } else if (avatar.accessory === 'ears') {
      head.add(sampled(new THREE.ConeGeometry(0.06, 0.14, 10), 180, [-0.11, 0.31, 0.02], [0, 0, 0.25]))
      head.add(sampled(new THREE.ConeGeometry(0.06, 0.14, 10), 180, [0.11, 0.31, 0.02], [0, 0, -0.25]))
    } else if (avatar.accessory === 'headphones') {
      head.add(sampled(new THREE.TorusGeometry(0.18, 0.018, 8, 32, Math.PI), 260, [0, 0.16, 0]))
      head.add(sampled(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), 140, [-0.17, 0.14, 0], [0, 0, Math.PI / 2]))
      head.add(sampled(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), 140, [0.17, 0.14, 0], [0, 0, Math.PI / 2]))
    }

    // Arms
    const mkArm = (side: 1 | -1) => {
      const sh = new THREE.Group()
      sh.position.set(0.22 * side, 0.42, 0)
      body.add(sh)
      sh.add(sampled(new THREE.CylinderGeometry(0.045, 0.036, 0.54, 14, 6), 440, [0, -0.26, 0]))
      if (side === 1 && avatar.accessory === 'mic') {
        sh.add(sampled(new THREE.SphereGeometry(0.04, 12, 10), 140, [0, -0.58, 0.04]))
      }
      return sh
    }
    const leftArm = mkArm(-1)
    const rightArm = mkArm(1)

    // Pedestal ring
    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(0.48, 0.51, 64)),
      track(new THREE.MeshBasicMaterial({ color: pal.glow, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })),
    )
    ring.rotation.x = -Math.PI / 2
    scene.add(ring)

    // Drag to rotate
    let dragging = false
    let lastX = 0
    const onDown = (e: PointerEvent) => {
      dragging = true
      lastX = e.clientX
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      yawOffset.current += (e.clientX - lastX) * 0.012
      lastX = e.clientX
    }
    const onUp = () => {
      dragging = false
    }
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)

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

    const pose = (t: number) => {
      uniforms.uTime.value = t
      const d = avatar.dance
      root.position.y = d === 'jump' ? Math.abs(Math.sin(t * 4.5)) * 0.22 : d === 'bounce' ? Math.abs(Math.sin(t * 5)) * 0.07 : 0
      root.rotation.y = yawOffset.current + (d === 'spin' ? t * 2.6 : Math.sin(t * 0.8) * 0.35)
      body.rotation.z = d === 'wave' ? Math.sin(t * 3.5) * 0.14 : d === 'shuffle' ? Math.sin(t * 6) * 0.09 : 0
      head.rotation.x = d === 'headbang' ? Math.sin(t * 8) * 0.28 : Math.sin(t * 2.5) * 0.05
      if (d === 'lasers') {
        leftArm.rotation.z = -2.3 + Math.sin(t * 6) * 0.35
        rightArm.rotation.z = 2.3 - Math.sin(t * 6) * 0.35
      } else if (d === 'wave') {
        leftArm.rotation.z = -1.2 + Math.sin(t * 4) * 0.6
        rightArm.rotation.z = 1.2 + Math.sin(t * 4 + 1) * 0.6
      } else {
        leftArm.rotation.z = -0.35 - Math.abs(Math.sin(t * 3)) * 0.5
        rightArm.rotation.z = 0.35 + Math.abs(Math.cos(t * 3)) * 0.5
      }
    }

    let raf = 0
    const start = performance.now()
    const loop = () => {
      raf = requestAnimationFrame(loop)
      pose((performance.now() - start) / 1000)
      renderer.render(scene, camera)
    }
    if (still) {
      pose(0.8)
      renderer.render(scene, camera)
    } else {
      loop()
    }

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [avatar, still])

  return <div ref={host} className={className} aria-label="3D customizable hologram avatar" role="img" />
}
