// src/types/express/index.d.ts
import { ApiResponse } from '../../utils/apiResponse';
import { JwtPayload } from 'jsonwebtoken';
import { AdminDocument } from '../../models/db/admin/admin';
import { UserDocument } from '../../models/db/user/user'; 

declare global {
  namespace Express {
    interface Request {
      apiResponse?: ApiResponse;
      txtId?: string;
      startTime?: number;
      user?: UserDocument | AdminDocument   | string | JwtPayload;
     
    }
  }
}
