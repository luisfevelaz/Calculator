export interface CalculateRequest {
  expression: string
}

export interface CalculateResponse {
  result: string
}

export interface CalculateErrorResponse {
  error: string
}
