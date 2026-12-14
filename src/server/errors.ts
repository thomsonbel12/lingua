export class ForbiddenError extends Error {
  constructor(message = "Bạn không có quyền thực hiện thao tác này") {
    super(message);
  }
}

export class NotFoundError extends Error {
  constructor(message = "Không tìm thấy nội dung") {
    super(message);
  }
}

export class ContentError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}
