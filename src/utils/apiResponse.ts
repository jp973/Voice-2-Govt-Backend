// src\utils\apiResponse.ts

import { Response } from 'express';

export interface ApiResponse<T = any> {
  statusCode?: number;
  success: boolean;
  message: string;
  data?: T;
  totalMessagesSentByAdmin?: number;
  page?: number;
  limit?: number;
  error?: any;
  [key: string]: any;
}

export function sendResponse<T>(res: Response, statusCode: number, payload: ApiResponse<T>) {
  return res.status(statusCode).send({
    statuscode: statusCode,                    
    success: payload.success,
    message: payload.message,
    data: payload.data ?? null,
    error: payload.error ?? null,
  });
}
