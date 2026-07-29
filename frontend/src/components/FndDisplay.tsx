const MAX_FONT_SIZE = 64
const MIN_FONT_SIZE = 32
const SHRINK_START_LENGTH = 6
const SHRINK_STEP = 4

interface FndDisplayProps {
  value: string
}

function getFontSize(value: string): number {
  const overflow = Math.max(0, value.length - SHRINK_START_LENGTH)
  const fontSize = MAX_FONT_SIZE - overflow * SHRINK_STEP
  return Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, fontSize))
}

function FndDisplay({ value }: FndDisplayProps) {
  return (
    <div
      data-testid="display"
      className="w-full overflow-x-auto whitespace-nowrap text-right text-white font-light"
      style={{ fontSize: `${getFontSize(value)}px` }}
    >
      {value}
    </div>
  )
}

export default FndDisplay
