import { AdaptiveDpr, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useState } from 'react'
import { director } from './director'
import { Swarm } from './Swarm'

interface Props {
  /** false cuando ninguna sección con 3D está en pantalla: el bucle se detiene. */
  active: boolean
  onReady: () => void
  onLost: () => void
}

export default function Stage({ active, onReady, onLost }: Props) {
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, 1.75))
  return (
    <Canvas
      flat
      dpr={dpr}
      camera={{ fov: 30, near: 1, far: 60, position: [0, 0, 16] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      frameloop={director.reduced ? 'demand' : active ? 'always' : 'never'}
      style={{ pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', onLost, { once: true })
        onReady()
      }}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <AdaptiveDpr />
      <ambientLight intensity={0.25} />
      <directionalLight position={[-5, 7, 9]} intensity={1.5} />
      <directionalLight position={[7, -2, 3]} intensity={0.8} color="#ff6a33" />
      <directionalLight position={[2, 4, -9]} intensity={2.2} color="#ff4500" />
      {/* Estudio de luz generado en local: no descarga ningún HDR. */}
      <Environment frames={1} resolution={128}>
        <Lightformer form="rect" intensity={3} position={[-5, 5, 5]} scale={[6, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2} position={[6, 1, 3]} scale={[1, 7, 1]} target={[0, 0, 0]} color="#ff7a45" />
        <Lightformer form="rect" intensity={1.4} position={[0, -6, 2]} scale={[8, 1, 1]} target={[0, 0, 0]} />
      </Environment>
      <Swarm />
    </Canvas>
  )
}
