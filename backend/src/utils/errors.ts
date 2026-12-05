export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'مورد درخواستی پیدا نشد.') {
    super(404, 'NOT_FOUND', message);
  }
}
