import { useState } from 'react'
import type { SkillCategoryId } from './homeData'

interface IsometricMatrixSvgProps {
  motionEnabled: boolean
  activeCategory: SkillCategoryId | null
}

interface TileSpec {
  id: string
  row: number
  col: number
  baseElevation: number
  cluster: SkillCategoryId
  accentDefault: boolean
}

const GRID_SIZE = 5
const TILE_HALF_W = 26
const TILE_HALF_H = 14.5
const ORIGIN_X = 180
const ORIGIN_Y = 86
const PRISM_DEPTH = 16

// Sculptural stepped elevation inspired by technical terrain & isometric keycap grids.
const ELEVATION_MAP: readonly (readonly number[])[] = [
  [5, 9, 15, 9, 5],
  [9, 17, 25, 17, 10],
  [14, 24, 34, 24, 15],
  [9, 16, 24, 16, 9],
  [5, 9, 14, 9, 5],
]

function clusterForColumn(col: number): SkillCategoryId {
  if (col <= 1) return 'software'
  if (col === 2) return 'ai'
  return 'tools'
}

const TILES: readonly TileSpec[] = (() => {
  const result: TileSpec[] = []
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      result.push({
        id: `${row}-${col}`,
        row,
        col,
        baseElevation: ELEVATION_MAP[row][col],
        cluster: clusterForColumn(col),
        accentDefault:
          (row === 2 && col === 2) ||
          (row === 1 && col === 2) ||
          (row === 2 && col === 1) ||
          (row === 2 && col === 3),
      })
    }
  }
  // Sort back-to-front in isometric painter's order.
  result.sort((a, b) => a.row + a.col - (b.row + b.col) || a.row - b.row)
  return result
})()

export function IsometricMatrixSvg({ motionEnabled, activeCategory }: IsometricMatrixSvgProps) {
  const [hoveredTile, setHoveredTile] = useState<{ row: number; col: number } | null>(null)

  const effectiveHover = motionEnabled ? hoveredTile : null

  return (
    <svg
      className="iso-matrix"
      viewBox="0 0 360 288"
      fill="none"
      aria-hidden="true"
      onPointerLeave={() => {
        if (hoveredTile !== null) setHoveredTile(null)
      }}
    >
      <defs>
        <radialGradient id="iso-warm-glow" cx="50%" cy="46%" r="44%">
          <stop offset="0%" stopColor="#ffa366" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#14141b" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="360" height="288" fill="url(#iso-warm-glow)" />

      {/* Subtle drafting coordinate frame */}
      <g stroke="#3f3d4b" strokeWidth="1">
        <path d="M16 28V16h12M344 28V16h-12M16 260v12h12M344 260v12h-12" />
        <line x1="28" y1="162" x2="180" y2="248" strokeDasharray="3 4" opacity="0.7" />
        <line x1="332" y1="162" x2="180" y2="248" strokeDasharray="3 4" opacity="0.7" />
        <line x1="180" y1="36" x2="180" y2="56" strokeDasharray="2 3" opacity="0.65" />
      </g>

      {/* Base plinth */}
      <polygon
        points="180,94 316,170 180,246 44,170"
        fill="#15151d"
        stroke="#393746"
        strokeWidth="1"
      />

      {/* Isometric pillars / keycaps */}
      <g>
        {TILES.map((tile) => {
          const x = ORIGIN_X + (tile.col - tile.row) * TILE_HALF_W
          const y = ORIGIN_Y + (tile.col + tile.row) * TILE_HALF_H
          const h = tile.baseElevation

          let lift = 0
          let isPrimaryHighlight = false
          let isSecondaryHighlight = false

          if (effectiveHover) {
            const dist =
              Math.abs(tile.row - effectiveHover.row) + Math.abs(tile.col - effectiveHover.col)
            if (dist === 0) {
              lift = -8
              isPrimaryHighlight = true
            } else if (dist === 1) {
              lift = -3.5
              isSecondaryHighlight = true
            }
          } else if (activeCategory && tile.cluster === activeCategory) {
            lift = motionEnabled ? -5 : 0
            isPrimaryHighlight = tile.row === 2
            isSecondaryHighlight = tile.row !== 2
          } else if (tile.accentDefault) {
            isPrimaryHighlight = tile.row === 2 && tile.col === 2
            isSecondaryHighlight = !(tile.row === 2 && tile.col === 2)
          }

          const topPoints = [
            `${x},${y - h}`,
            `${x + TILE_HALF_W},${y + TILE_HALF_H - h}`,
            `${x},${y + 2 * TILE_HALF_H - h}`,
            `${x - TILE_HALF_W},${y + TILE_HALF_H - h}`,
          ].join(' ')

          const leftPoints = [
            `${x - TILE_HALF_W},${y + TILE_HALF_H - h}`,
            `${x},${y + 2 * TILE_HALF_H - h}`,
            `${x},${y + 2 * TILE_HALF_H + PRISM_DEPTH}`,
            `${x - TILE_HALF_W},${y + TILE_HALF_H + PRISM_DEPTH}`,
          ].join(' ')

          const rightPoints = [
            `${x},${y + 2 * TILE_HALF_H - h}`,
            `${x + TILE_HALF_W},${y + TILE_HALF_H - h}`,
            `${x + TILE_HALF_W},${y + TILE_HALF_H + PRISM_DEPTH}`,
            `${x},${y + 2 * TILE_HALF_H + PRISM_DEPTH}`,
          ].join(' ')

          const topFill = isPrimaryHighlight
            ? '#332620'
            : isSecondaryHighlight
              ? '#27232c'
              : '#20202a'
          const topStroke = isPrimaryHighlight
            ? '#ffa366'
            : isSecondaryHighlight
              ? '#c18e6e'
              : '#656275'
          const leftFill = isPrimaryHighlight ? '#241c19' : '#181822'
          const rightFill = isPrimaryHighlight ? '#1d1715' : '#13131b'
          const sideStroke = isPrimaryHighlight ? '#9e6949' : '#3d3b4a'

          return (
            <g
              key={tile.id}
              className="iso-tile"
              style={lift !== 0 ? { transform: `translateY(${lift}px)` } : undefined}
              onPointerEnter={
                motionEnabled ? () => setHoveredTile({ row: tile.row, col: tile.col }) : undefined
              }
            >
              <polygon points={leftPoints} fill={leftFill} stroke={sideStroke} strokeWidth="0.95" />
              <polygon
                points={rightPoints}
                fill={rightFill}
                stroke={sideStroke}
                strokeWidth="0.95"
              />
              <polygon
                points={topPoints}
                fill={topFill}
                stroke={topStroke}
                strokeWidth={isPrimaryHighlight ? '1.35' : '1.05'}
              />
              {isPrimaryHighlight && (
                <circle cx={x} cy={y + TILE_HALF_H - h} r="2.4" fill="#ffa366" />
              )}
            </g>
          )
        })}
      </g>

      {/* Quiet technical coordinate legend */}
      <g fill="#9e9aa8" fontFamily="ui-monospace, Menlo, monospace" fontSize="9.5">
        <text x="26" y="34">
          ISO // 5×5
        </text>
        <text x="256" y="268">
          CLUSTERS 01–03
        </text>
      </g>
    </svg>
  )
}
