"use client"

/*
 * Animated, Bayer-dithered pixel "wave" that hangs from the top of the hero.
 */

import { useEffect, useRef } from "react"

type Rgb = [number, number, number]

// Tailwind neutral scale: lightest (top of the band) -> darkest (near the edge),
// then the accent used on spike tips.
const PALETTE: Rgb[] = [
  [229, 229, 229], // neutral-200
  [212, 212, 212], // neutral-300
  [186, 186, 186], // ~neutral-350
  [163, 163, 163], // neutral-400
  [64, 64, 64], //    neutral-700 (accent)
]

const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

const PIXEL_SIZE = 4
const TIME_SEED = 14.2
const APPEAR_DURATION = 0.65
// Padding (CSS px) added around each `data-dither-clear` element.
const CLEAR_PAD_X = 18
const CLEAR_PAD_Y = 12

function hash1(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function hash2(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function smooth(t: number) {
  return t * t * (3 - 2 * t)
}

function noise1D(x: number) {
  const i = Math.floor(x)
  const f = smooth(x - i)
  return hash1(i) + (hash1(i + 1) - hash1(i)) * f
}

function noise2D(x: number, y: number) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = smooth(x - ix)
  const fy = smooth(y - iy)
  const a = hash2(ix, iy)
  const b = hash2(ix + 1, iy)
  const c = hash2(ix, iy + 1)
  const d = hash2(ix + 1, iy + 1)
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
}

function ridge1D(x: number) {
  const n = 1 - Math.abs(noise1D(x) * 2 - 1)
  return n * n * n
}

function columnProfile(nx: number, t: number, rows: number, pointerX: number, pointerStrength: number) {
  const macro = noise1D(nx * 3.1 + t * 0.055)
  const valley = Math.pow(noise1D(nx * 5.6 - t * 0.042 + 19.3), 1.75)
  const primarySpike = ridge1D(nx * 8.2 + t * 0.08 + 4.7)
  const sharpSpike = ridge1D(nx * 19.4 - t * 0.1 + 31.2)
  const grit = (noise1D(nx * 44 + t * 0.13 + 7.1) - 0.5) * 0.095

  let edgeFrac =
    0.55 + (macro - 0.5) * 0.28 - valley * 0.29 + primarySpike * 0.27 + sharpSpike * 0.17 + grit

  let pointerBoost = 0
  if (pointerStrength > 0.005) {
    const dx = nx - pointerX
    const influence = Math.exp(-(dx * dx) / 0.018)
    const localSpike = ridge1D(nx * 14 - t * 0.35 + 2.3)
    edgeFrac += (localSpike - 0.35) * 0.16 * influence * pointerStrength
    pointerBoost = influence * pointerStrength * 0.25
  }

  return {
    edgeRow: Math.max(0.14, Math.min(0.94, edgeFrac)) * rows,
    spikeStrength: Math.min(1, primarySpike * 0.85 + sharpSpike * 0.65 + pointerBoost),
    valleyDepth: valley,
  }
}

/** Ellipse in canvas-pixel units around an element to keep clear. */
interface Clearing {
  cx: number
  cy: number
  rx: number
  ry: number
}

export function HeroFluidDither({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    const host = canvas?.parentElement
    if (!canvas || !ctx || !host) return

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let cols = 0
    let rows = 0
    let imageData: ImageData | null = null
    let clearings: Clearing[] = []
    let frameId = 0
    let visible = true
    let elapsed = 0
    let appearElapsed = reducedMotion.matches ? APPEAR_DURATION : 0
    let lastTimestamp = 0
    let lastDrawTimestamp = 0
    let pointerX = -1
    let pointerStrength = 0

    const measureClearings = () => {
      const canvasRect = canvas.getBoundingClientRect()
      clearings = Array.from(host.querySelectorAll<HTMLElement>("[data-dither-clear]")).map((el) => {
        const r = el.getBoundingClientRect()
        return {
          cx: (r.left + r.width / 2 - canvasRect.left) / PIXEL_SIZE,
          cy: (r.top + r.height / 2 - canvasRect.top) / PIXEL_SIZE,
          rx: (r.width / 2 + CLEAR_PAD_X) / PIXEL_SIZE,
          ry: (r.height / 2 + CLEAR_PAD_Y) / PIXEL_SIZE,
        }
      })
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      cols = Math.max(1, Math.ceil(rect.width / PIXEL_SIZE))
      rows = Math.max(1, Math.ceil(rect.height / PIXEL_SIZE))
      canvas.width = cols
      canvas.height = rows
      imageData = ctx.createImageData(cols, rows)
      measureClearings()
    }

    const clearingCut = (c: number, r: number, wobble: number) => {
      let cut = 0
      for (const cl of clearings) {
        const dx = (c + 0.5 - cl.cx) / cl.rx
        const dy = (r + 0.5 - cl.cy) / cl.ry
        const d = dx * dx + dy * dy + wobble
        if (d < 1.35) cut = Math.max(cut, Math.pow(1 - d / 1.35, 1.4) * 1.15)
      }
      return cut
    }

    const draw = (time: number) => {
      if (cols <= 1 || rows <= 1 || !imageData) return
      const data = imageData.data
      data.fill(0)

      const t = time + TIME_SEED
      const colSpan = Math.max(1, cols - 1)
      const rowSpan = Math.max(1, rows - 1)
      const rawAppear = Math.max(0, Math.min(1, appearElapsed / APPEAR_DURATION))
      const revealFloor = 0.14 + (1 - Math.pow(1 - rawAppear, 3)) * 0.86

      for (let c = 0; c < cols; c++) {
        const nx = c / colSpan
        const { edgeRow, spikeStrength, valleyDepth } = columnProfile(nx, t, rows, pointerX, pointerStrength)
        const scatterRows = 4.5 + spikeStrength * 5
        const maxRow = Math.min(rows - 1, Math.ceil(edgeRow + scatterRows))
        const colJitter = (noise1D(nx * 14 + 3.7) - 0.5) * 0.22

        for (let r = 0; r <= maxRow; r++) {
          const distBelow = r - edgeRow
          const ny = r / rowSpan
          const bayer = (BAYER_4X4[(r & 3) * 4 + (c & 3)] + 0.5) / 16

          const voidBroad = noise2D(nx * 7.4 + t * 0.048, ny * 3.8 - t * 0.032)
          const voidFine = noise2D(nx * 17.5 - t * 0.065 + 11.4, ny * 8.2 + t * 0.04)
          const pocket = voidBroad * 0.66 + voidFine * 0.34

          // Top-down materialize cascade on mount.
          const appearMask =
            rawAppear >= 1
              ? 1
              : Math.max(0, Math.min(1, (revealFloor * 1.28 - ny * 0.95 + colJitter) * 2.4))
          if (appearMask <= 0) continue

          const cut = clearingCut(c, r, (voidFine - 0.5) * 0.28)

          let lit: boolean
          let progress = 1
          if (distBelow <= 0) {
            progress = Math.max(0, Math.min(1, r / Math.max(1, edgeRow)))
            const topAnchor = Math.max(0, 1 - ny * 2.6) * 0.24
            const bodyDensity =
              0.26 + (1 - progress) * 0.32 + spikeStrength * 0.32 * progress - valleyDepth * 0.14
            const spaceCut = pocket < 0.42 ? (0.42 - pocket) * 2.05 : 0
            const roughGrain = (voidFine - 0.5) * 0.36
            const density =
              Math.max(0, Math.min(0.95, bodyDensity + topAnchor + roughGrain - spaceCut - cut)) * appearMask
            lit = density > bayer
          } else {
            const falloff = Math.max(0, 1 - distBelow / scatterRows)
            const scatter =
              Math.max(
                0,
                falloff * falloff * (0.38 + spikeStrength * 0.44) * (0.35 + voidFine * 0.95) - cut,
              ) * appearMask
            lit = scatter > bayer
          }
          if (!lit) continue

          const bayerColor = (BAYER_4X4[((r + 2) & 3) * 4 + ((c + 1) & 3)] + 0.5) / 16
          const accentChance =
            Math.max(0, (spikeStrength - 0.36) * 1.45) * Math.pow(progress, 1.35) +
            (distBelow > 0 && spikeStrength > 0.48 ? 0.32 : 0)

          let stop: number
          if (accentChance > bayerColor) {
            stop = 4
          } else {
            const tone = Math.max(
              0,
              Math.min(1, progress * 0.68 + (1 - pocket) * 0.22 + (voidBroad - 0.5) * 0.26),
            )
            const scaled = tone * 3
            const base = Math.min(2, Math.floor(scaled))
            stop = base + (scaled - base > bayerColor ? 1 : 0)
          }

          const [cr, cg, cb] = PALETTE[stop]
          const o = (r * cols + c) * 4
          data[o] = cr
          data[o + 1] = cg
          data[o + 2] = cb
          data[o + 3] = 255
        }
      }

      ctx.putImageData(imageData, 0, 0)
    }

    const stopLoop = () => {
      if (frameId) cancelAnimationFrame(frameId)
      frameId = 0
      lastTimestamp = 0
      lastDrawTimestamp = 0
    }

    const tick = (timestamp: number) => {
      frameId = 0
      if (!visible || document.hidden || reducedMotion.matches) {
        lastTimestamp = 0
        lastDrawTimestamp = 0
        return
      }

      const dt = lastTimestamp ? Math.min(0.05, (timestamp - lastTimestamp) / 1000) : 0
      lastTimestamp = timestamp
      elapsed += dt
      if (appearElapsed < APPEAR_DURATION) appearElapsed = Math.min(APPEAR_DURATION, appearElapsed + dt)

      pointerStrength =
        pointerX < 0 ? Math.max(0, pointerStrength - dt * 1.6) : Math.min(1, pointerStrength + dt * 2.4)

      // Full frame rate during the reveal and while hovering; ~20fps otherwise.
      const highPriority = appearElapsed < APPEAR_DURATION || pointerStrength > 0.005
      if (highPriority || !lastDrawTimestamp || timestamp - lastDrawTimestamp >= 50) {
        lastDrawTimestamp = timestamp
        draw(elapsed)
      }
      frameId = requestAnimationFrame(tick)
    }

    const syncPlayback = () => {
      if (reducedMotion.matches) {
        stopLoop()
        pointerStrength = 0
        appearElapsed = APPEAR_DURATION
        draw(elapsed)
        return
      }
      if (visible && !document.hidden && !frameId) {
        lastTimestamp = 0
        frameId = requestAnimationFrame(tick)
      } else if (!visible || document.hidden) {
        stopLoop()
      }
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (reducedMotion.matches || e.pointerType !== "mouse") return
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || e.clientY > rect.bottom) {
        pointerX = -1
        return
      }
      pointerX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    }
    const resetPointer = () => {
      pointerX = -1
    }

    const resizeObserver = new ResizeObserver(() => {
      resize()
      draw(elapsed)
    })
    resizeObserver.observe(canvas)
    // Clearings follow nav layout changes (e.g. wrapping, font load).
    host.querySelectorAll("[data-dither-clear]").forEach((el) => resizeObserver.observe(el))

    const intersectionObserver = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting)
      syncPlayback()
    })
    intersectionObserver.observe(canvas)

    host.addEventListener("pointermove", handlePointerMove)
    host.addEventListener("pointerleave", resetPointer)
    host.addEventListener("pointercancel", resetPointer)
    document.addEventListener("visibilitychange", syncPlayback)
    reducedMotion.addEventListener("change", syncPlayback)

    resize()
    draw(elapsed)
    syncPlayback()

    return () => {
      stopLoop()
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      host.removeEventListener("pointermove", handlePointerMove)
      host.removeEventListener("pointerleave", resetPointer)
      host.removeEventListener("pointercancel", resetPointer)
      document.removeEventListener("visibilitychange", syncPlayback)
      reducedMotion.removeEventListener("change", syncPlayback)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />
}
