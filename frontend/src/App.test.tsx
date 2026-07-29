import { render, screen, waitFor } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

function mockFetchOnce(body: unknown, ok = true) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok,
      json: () => Promise.resolve(body),
    }),
  )
}

async function pressButtons(user: UserEvent, labels: string[]) {
  for (const label of labels) {
    await user.click(screen.getByRole('button', { name: label }))
  }
}

describe('App', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows 0 on initial render', () => {
    render(<App />)
    expect(screen.getByTestId('display')).toHaveTextContent('0')
  })

  it('builds an expression from digit and operator button presses', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '2' }))
    await user.click(screen.getByRole('button', { name: '+' }))
    await user.click(screen.getByRole('button', { name: '3' }))

    expect(screen.getByTestId('display')).toHaveTextContent('2+3')
  })

  it('sends the built expression to the backend and displays the result', async () => {
    mockFetchOnce({ result: '5' })
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '2' }))
    await user.click(screen.getByRole('button', { name: '+' }))
    await user.click(screen.getByRole('button', { name: '3' }))
    await user.click(screen.getByRole('button', { name: '=' }))

    await waitFor(() =>
      expect(screen.getByTestId('display')).toHaveTextContent('5'),
    )

    expect(fetch).toHaveBeenCalledWith(
      'http://localhost:4000/api/calculate',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ expression: '2+3' }),
      }),
    )
  })

  it('translates display symbols to backend tokens before sending', async () => {
    mockFetchOnce({ result: '20' })
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '2' }))
    await user.click(screen.getByRole('button', { name: '×' }))
    await user.click(screen.getByRole('button', { name: '3' }))
    await user.click(screen.getByRole('button', { name: '=' }))

    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:4000/api/calculate',
        expect.objectContaining({
          body: JSON.stringify({ expression: '2*3' }),
        }),
      ),
    )
  })

  it('shows an error message when the backend returns an error', async () => {
    mockFetchOnce({ error: 'division by zero' })
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '1' }))
    await user.click(screen.getByRole('button', { name: '÷' }))
    await user.click(screen.getByRole('button', { name: '0' }))
    await user.click(screen.getByRole('button', { name: '=' }))

    await waitFor(() =>
      expect(screen.getByText('division by zero')).toBeInTheDocument(),
    )
  })

  it('does nothing when = is pressed with an empty expression', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '=' }))

    expect(fetch).not.toHaveBeenCalled()
  })

  it('clears the expression and result when C is pressed', async () => {
    mockFetchOnce({ result: '5' })
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '2' }))
    await user.click(screen.getByRole('button', { name: '+' }))
    await user.click(screen.getByRole('button', { name: '3' }))
    await user.click(screen.getByRole('button', { name: '=' }))
    await waitFor(() =>
      expect(screen.getByTestId('display')).toHaveTextContent('5'),
    )

    await user.click(screen.getByRole('button', { name: 'C' }))

    expect(screen.getByTestId('display')).toHaveTextContent('0')
  })

  it('erases the last character with the backspace button', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '2' }))
    await user.click(screen.getByRole('button', { name: '3' }))
    await user.click(screen.getByRole('button', { name: '⌫' }))

    expect(screen.getByTestId('display')).toHaveTextContent('2')
  })

  it('builds and evaluates a complex expression with parentheses, power, and sqrt', async () => {
    mockFetchOnce({ result: '225' })
    const user = userEvent.setup()
    render(<App />)

    // (2×3)^3+√(81)
    await pressButtons(user, [
      '(', '2', '×', '3', ')', '^', '3', '+', '√', '8', '1', ')',
    ])

    expect(screen.getByTestId('display')).toHaveTextContent(
      '(2×3)^3+√(81)',
    )

    await pressButtons(user, ['='])

    await waitFor(() =>
      expect(screen.getByTestId('display')).toHaveTextContent('225'),
    )
    expect(fetch).toHaveBeenCalledWith(
      'http://localhost:4000/api/calculate',
      expect.objectContaining({
        body: JSON.stringify({ expression: '(2*3)^3+sqrt(81)' }),
      }),
    )
  })

  it('builds and evaluates a complex expression with nested parentheses and division', async () => {
    mockFetchOnce({ result: '6' })
    const user = userEvent.setup()
    render(<App />)

    // (10−4)^2÷(3+3)
    await pressButtons(user, [
      '(', '1', '0', '−', '4', ')', '^', '2', '÷', '(', '3', '+', '3', ')', '=',
    ])

    await waitFor(() =>
      expect(screen.getByTestId('display')).toHaveTextContent('6'),
    )
    expect(fetch).toHaveBeenCalledWith(
      'http://localhost:4000/api/calculate',
      expect.objectContaining({
        body: JSON.stringify({ expression: '(10-4)^2/(3+3)' }),
      }),
    )
  })

  it('builds and evaluates a complex expression combining percent and sqrt', async () => {
    mockFetchOnce({ result: '440' })
    const user = userEvent.setup()
    render(<App />)

    // (200+10%)×√(4)
    await pressButtons(user, [
      '(', '2', '0', '0', '+', '1', '0', '%', ')', '×', '√', '4', ')', '=',
    ])

    await waitFor(() =>
      expect(screen.getByTestId('display')).toHaveTextContent('440'),
    )
    expect(fetch).toHaveBeenCalledWith(
      'http://localhost:4000/api/calculate',
      expect.objectContaining({
        body: JSON.stringify({ expression: '(200+10%)*sqrt(4)' }),
      }),
    )
  })
})
