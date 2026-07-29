export type FndButtonSize = 'small' | 'medium' | 'large'
export type FndButtonColor = 'number' | 'operator' | 'action'

interface FndButtonProps {
  label: string
  size?: FndButtonSize
  color?: FndButtonColor
  onClick: () => void
  className?: string
}

const sizeClasses: Record<FndButtonSize, string> = {
  small: 'text-lg',
  medium: 'text-2xl',
  large: 'text-3xl',
}

const colorClasses: Record<FndButtonColor, string> = {
  number: 'bg-neutral-700 hover:bg-neutral-600 text-white',
  operator: 'bg-neutral-800 hover:bg-neutral-700 text-white',
  action: 'bg-black hover:bg-neutral-900 text-white',
}

function FndButton({
  label,
  size = 'medium',
  color = 'number',
  onClick,
  className = '',
}: FndButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center rounded-2xl font-medium transition-colors duration-150 active:scale-95 cursor-pointer ${sizeClasses[size]} ${colorClasses[color]} ${className}`}
    >
      {label}
    </button>
  )
}

export default FndButton
