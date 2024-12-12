import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";

// Define a type that represents the possible input to serializeBigInt
type SerializableData =
  | null
  | undefined
  | string
  | number
  | boolean
  | bigint
  | SerializableData[]
  | { [key: string]: SerializableData };

const serializeBigInt = (data: SerializableData): SerializableData => {
  if (data === null || data === undefined) {
    return data;
  }

  if (typeof data === "bigint") {
    return data.toString(); // Convert BigInt to string
  }

  if (Array.isArray(data)) {
    return data.map(serializeBigInt); // Recursively process arrays
  }

  if (typeof data === "object") {
    // Recursively process objects
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [key, serializeBigInt(value)]),
    );
  }

  // For primitive types, return as-is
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
