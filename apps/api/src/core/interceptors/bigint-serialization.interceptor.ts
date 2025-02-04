import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Decimal } from "@prisma/client/runtime/library";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";

type SerializableData =
  | null
  | undefined
  | string
  | number
  | boolean
  | bigint
  | Date
  | SerializableData[]
  | { [key: string]: SerializableData };

const serializeBigInt = (data: SerializableData): SerializableData => {
  if (data === null || data === undefined) {
    return data;
  }

  if (typeof data === "bigint") {
    return data.toString();
  }

  if (data instanceof Decimal) {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map(serializeBigInt);
  }

  if (typeof data === "object") {
    // Handle Date objects before general objects to prevent unnecessary processing
    if (Object.prototype.toString.call(data) === "[object Date]") {
      return data;
    }

    // Process plain objects, preserving their structure
    return Object.entries(data).reduce(
      (acc, [key, value]) => {
        acc[key] = serializeBigInt(value);
        return acc;
      },
      {} as Record<string, SerializableData>,
    );
  }

  return data;
};

@Injectable()
export class BigIntSerializationInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<SerializableData> {
    return next.handle().pipe(map((data) => serializeBigInt(data)));
  }
}
