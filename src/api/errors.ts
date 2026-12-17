/** Ein Fehler zu einem Formularfeld, wie ihn das Backend liefert */
export interface FieldError {
  field: string
  message: string
}

/** Fehlerformat aller Backend-Antworten mit Status 4xx und 5xx */
export interface ErrorResponse {
  status: number
  error: string
  message: string
  path: string
  fields?: FieldError[]
}

/** Fehler eines API-Aufrufs, immer mit deutscher Meldung für die Oberfläche */
export class ApiError extends Error {
  readonly status: number
  readonly fields: FieldError[]

  constructor(status: number, message: string, fields: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

export const NETWORK_ERROR_MESSAGE = 'Der Server ist gerade nicht erreichbar.'
