import type { MapId } from '../game/maps'
import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import type { DrawScene } from '../game/sessionLoop'
import type { Theme } from '../theme'

const GameScene = lazy(() => import('../game3d/GameScene'))

export interface SceneProps {
  theme: Theme
  mapId?: MapId
  shakeEnabled?: boolean
  connect: (draw: DrawScene | null) => void
  onFailure: () => void
}

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error) {
    console.warn('Word Castle 3D:', error.message)
    this.props.onFailure()
  }
  render() { return this.state.failed ? null : this.props.children }
}

export default function SceneViewport(props: SceneProps) {
  const supported = typeof WebGL2RenderingContext !== 'undefined'
  useEffect(() => {
    if (!supported) props.onFailure()
  }, [supported, props.onFailure])
  if (!supported) return null
  return <div className="royal-scene" aria-hidden="true">
    <SceneBoundary onFailure={props.onFailure}>
      <Suspense fallback={null}><GameScene {...props} /></Suspense>
    </SceneBoundary>
  </div>
}
