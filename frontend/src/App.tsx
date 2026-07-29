import FndButton from './components/FndButton'
import type { FndButtonColor } from './components/FndButton'
import FndDisplay from './components/FndDisplay'
import useCalculator from './hooks/useCalculator'

interface ButtonConfig {
  label: string
  color: FndButtonColor
  className: string
  onClick: () => void
}

function App() {
  const {
    displayValue,
    expression,
    result,
    error,
    isLoading,
    inputDigit,
    inputOperator,
    inputDecimal,
    inputParenthesis,
    inputSqrt,
    eraseLast,
    clear,
    calculate,
  } = useCalculator()

  const buttons: ButtonConfig[] = [
    { label: 'C', color: 'action', className: 'col-start-1 row-start-1', onClick: clear },
    { label: '(', color: 'operator', className: 'col-start-2 row-start-1', onClick: () => inputParenthesis('(') },
    { label: ')', color: 'operator', className: 'col-start-3 row-start-1', onClick: () => inputParenthesis(')') },
    { label: '%', color: 'operator', className: 'col-start-4 row-start-1', onClick: () => inputOperator('%') },
    { label: '÷', color: 'operator', className: 'col-start-5 row-start-1', onClick: () => inputOperator('÷') },

    { label: '7', color: 'number', className: 'col-start-1 row-start-2', onClick: () => inputDigit('7') },
    { label: '8', color: 'number', className: 'col-start-2 row-start-2', onClick: () => inputDigit('8') },
    { label: '9', color: 'number', className: 'col-start-3 row-start-2', onClick: () => inputDigit('9') },
    { label: '×', color: 'operator', className: 'col-start-4 row-start-2', onClick: () => inputOperator('×') },
    { label: '^', color: 'operator', className: 'col-start-5 row-start-2', onClick: () => inputOperator('^') },

    { label: '4', color: 'number', className: 'col-start-1 row-start-3', onClick: () => inputDigit('4') },
    { label: '5', color: 'number', className: 'col-start-2 row-start-3', onClick: () => inputDigit('5') },
    { label: '6', color: 'number', className: 'col-start-3 row-start-3', onClick: () => inputDigit('6') },
    { label: '−', color: 'operator', className: 'col-start-4 row-start-3', onClick: () => inputOperator('−') },
    { label: '√', color: 'operator', className: 'col-start-5 row-start-3', onClick: inputSqrt },

    { label: '1', color: 'number', className: 'col-start-1 row-start-4', onClick: () => inputDigit('1') },
    { label: '2', color: 'number', className: 'col-start-2 row-start-4', onClick: () => inputDigit('2') },
    { label: '3', color: 'number', className: 'col-start-3 row-start-4', onClick: () => inputDigit('3') },
    { label: '+', color: 'operator', className: 'col-start-4 row-start-4', onClick: () => inputOperator('+') },

    { label: '0', color: 'number', className: 'col-start-1 row-start-5', onClick: () => inputDigit('0') },
    { label: '.', color: 'number', className: 'col-start-2 row-start-5', onClick: inputDecimal },
    { label: '⌫', color: 'operator', className: 'col-start-3 row-start-5', onClick: eraseLast },
    { label: '=', color: 'action', className: 'col-start-4 row-start-5', onClick: calculate },
  ]

  return (
    <div className="flex min-h-dvh items-center justify-center bg-neutral-950 sm:p-4">
      <div className="flex min-h-dvh w-full flex-col bg-neutral-900 p-4 sm:min-h-0 sm:max-w-sm sm:rounded-[2rem] sm:border sm:border-neutral-800 sm:p-6 sm:shadow-2xl">
        <div className="mb-4 min-h-24 shrink-0 rounded-2xl bg-black px-4 py-3">
          <div className="h-6 truncate text-right text-lg text-neutral-500">
            {expression && result ? expression : ' '}
          </div>
          <FndDisplay value={isLoading ? '...' : displayValue} />
        </div>

        {error && (
          <div className="mb-2 shrink-0 text-right text-sm text-red-400">
            {error}
          </div>
        )}

        <div className="grid flex-1 grid-cols-5 grid-rows-5 gap-2 [grid-auto-rows:1fr] sm:flex-none sm:gap-3">
          {buttons.map((button) => (
            <FndButton
              key={button.label}
              label={button.label}
              color={button.color}
              size="medium"
              onClick={button.onClick}
              className={`h-full w-full sm:h-16 ${button.className}`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default App
