import { useState, useCallback } from 'react'
import type {
  CalculateErrorResponse,
  CalculateResponse,
} from '../types/calculator'

const CALCULATE_ENDPOINT = 'http://localhost:4000/api/calculate'

const DISPLAY_TO_BACKEND_TOKENS: [string, string][] = [
  ['×', '*'],
  ['÷', '/'],
  ['−', '-'],
  ['√(', 'sqrt('],
]

function toBackendExpression(expression: string): string {
  return DISPLAY_TO_BACKEND_TOKENS.reduce(
    (acc, [displayToken, backendToken]) =>
      acc.split(displayToken).join(backendToken),
    expression,
  )
}

function useCalculator() {
  const [expression, setExpression] = useState('')
  const [result, setResult] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [justCalculated, setJustCalculated] = useState(false)

  const displayValue = expression || result || '0'

  const appendToken = useCallback(
    (token: string, options?: { resetAfterResult?: boolean }) => {
      setError(null)
      setExpression((prev) => {
        if (justCalculated) {
          const shouldReset = options?.resetAfterResult ?? true
          return shouldReset ? token : (result || '') + token
        }
        return prev + token
      })
      setJustCalculated(false)
    },
    [justCalculated, result],
  )

  const inputDigit = useCallback(
    (digit: string) => appendToken(digit, { resetAfterResult: true }),
    [appendToken],
  )

  const inputOperator = useCallback(
    (operator: string) => appendToken(operator, { resetAfterResult: false }),
    [appendToken],
  )

  const inputDecimal = useCallback(() => appendToken('.'), [appendToken])

  const inputParenthesis = useCallback(
    (paren: '(' | ')') => appendToken(paren),
    [appendToken],
  )

  const inputSqrt = useCallback(() => appendToken('√('), [appendToken])

  const eraseLast = useCallback(() => {
    setError(null)
    if (justCalculated) {
      setExpression(result.slice(0, -1))
      setResult('')
      setJustCalculated(false)
      return
    }
    setExpression((prev) => prev.slice(0, -1))
  }, [justCalculated, result])

  const clear = useCallback(() => {
    setExpression('')
    setResult('')
    setError(null)
    setJustCalculated(false)
  }, [])

  const calculate = useCallback(async () => {
    if (!expression) return

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(CALCULATE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expression: toBackendExpression(expression) }),
      })

      const data: CalculateResponse | CalculateErrorResponse =
        await response.json()

      if (!response.ok || 'error' in data) {
        throw new Error('error' in data ? data.error : 'Calculation failed')
      }

      setResult(data.result)
      setExpression('')
      setJustCalculated(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Calculation failed')
    } finally {
      setIsLoading(false)
    }
  }, [expression])

  return {
    displayValue,
    expression,
    result,
    isLoading,
    error,
    inputDigit,
    inputOperator,
    inputDecimal,
    inputParenthesis,
    inputSqrt,
    eraseLast,
    clear,
    calculate,
  }
}

export default useCalculator
