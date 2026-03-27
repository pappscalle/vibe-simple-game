import { useEffect, useCallback, useReducer } from 'react'

const GRID = 20
const TICK = 150

type Point = { x: number; y: number }
type Dir = { x: number; y: number }

type State = {
  snake: Point[]
  food: Point
  dir: Dir
  nextDir: Dir
  running: boolean
  dead: boolean
  score: number
}

type Action =
  | { type: 'TICK' }
  | { type: 'DIR'; dir: Dir }
  | { type: 'RESTART' }

function randomFood(snake: Point[]): Point {
  let p: Point
  do {
    p = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) }
  } while (snake.some(s => s.x === p.x && s.y === p.y))
  return p
}

const initial: State = {
  snake: [{ x: 10, y: 10 }],
  food: { x: 5, y: 5 },
  dir: { x: 1, y: 0 },
  nextDir: { x: 1, y: 0 },
  running: true,
  dead: false,
  score: 0,
}

function reducer(state: State, action: Action): State {
  if (action.type === 'RESTART') return { ...initial, food: randomFood(initial.snake) }

  if (action.type === 'DIR') {
    const { dir } = action
    if (dir.x === -state.dir.x && dir.y === -state.dir.y) return state
    return { ...state, nextDir: dir }
  }

  if (action.type === 'TICK' && state.running && !state.dead) {
    const dir = state.nextDir
    const head = { x: state.snake[0].x + dir.x, y: state.snake[0].y + dir.y }

    const hitWall = head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID
    const hitSelf = state.snake.some(s => s.x === head.x && s.y === head.y)

    if (hitWall || hitSelf) return { ...state, dead: true, running: false }

    const ate = head.x === state.food.x && head.y === state.food.y
    const newSnake = [head, ...state.snake.slice(0, ate ? undefined : -1)]

    return {
      ...state,
      snake: newSnake,
      food: ate ? randomFood(newSnake) : state.food,
      dir,
      score: ate ? state.score + 1 : state.score,
    }
  }

  return state
}

const DIRS: Record<string, Dir> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
}

export default function SnakeGame() {
  const [state, dispatch] = useReducer(reducer, initial)

  useEffect(() => {
    const id = setInterval(() => dispatch({ type: 'TICK' }), TICK)
    return () => clearInterval(id)
  }, [])

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (DIRS[e.key]) {
      e.preventDefault()
      if (state.dead) dispatch({ type: 'RESTART' })
      else dispatch({ type: 'DIR', dir: DIRS[e.key] })
    }
  }, [state.dead])

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKey])

  const snakeSet = new Set(state.snake.map(s => `${s.x},${s.y}`))

  const getCellStyle = (x: number, y: number): React.CSSProperties => {
    if (state.food.x === x && state.food.y === y) return { ...styles.cell, ...styles.food }

    const idx = state.snake.findIndex(s => s.x === x && s.y === y)
    if (idx === -1) return styles.cell

    const has = (dx: number, dy: number) => snakeSet.has(`${x + dx},${y + dy}`)
    const up = has(0, -1), down = has(0, 1), left = has(-1, 0), right = has(1, 0)

    const R = '6px', Z = '0px'
    const borderRadius = [
      up || left    ? Z : R,
      up || right   ? Z : R,
      down || right ? Z : R,
      down || left  ? Z : R,
    ].join(' ')

    const color = idx === 0 ? styles.head.background : styles.body.background
    return { ...styles.cell, background: color as string, borderRadius }
  }

  return (
    <div style={styles.page}>
      <h1 style={styles.title}>Snake</h1>
      <p style={styles.score}>Score: {state.score}</p>
      <div style={styles.grid}>
        {Array.from({ length: GRID }, (_, y) =>
          Array.from({ length: GRID }, (_, x) => (
            <div key={`${x}-${y}`} style={getCellStyle(x, y)} />
          ))
        )}
      </div>
      <p style={{ ...styles.gameOver, visibility: state.dead ? 'visible' : 'hidden' }}>
        Game Over — press any arrow key to restart
      </p>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: '#111',
    color: '#eee',
    fontFamily: 'monospace',
  },
  title: { margin: '0 0 8px', fontSize: 28 },
  score: { margin: '0 0 12px', fontSize: 18 },
  grid: {
    display: 'grid',
    gridTemplateColumns: `repeat(${GRID}, 25px)`,
    gridTemplateRows: `repeat(${GRID}, 25px)`,
    background: '#222',
    border: '2px solid #333',
  },
  cell: { width: 25, height: 25, background: '#2a2a2a' },
  head: { background: '#90ee90' },
  body: { background: '#228b22' },
  food: { background: '#e53935', borderRadius: '50%' },
  gameOver: { marginTop: 16, fontSize: 16, color: '#ff6b6b' },
}
