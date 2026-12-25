class ApiResponse {
  constructor(statusCode, data, message = "Success<3", meta) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
    if (meta !== undefined) this.meta = meta;
  }
}

export { ApiResponse };
