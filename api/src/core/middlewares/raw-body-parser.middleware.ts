import { Request, RequestHandler } from 'express';
import * as express from 'express';

export interface RawBodyRequest extends Request {
  rawBodyBuffer?: Buffer;
  rawBody?: string;
}

type RawBodyParserOptions = {
  limit?: string;
  contentType?: string;
};

/**
 * Creates a middleware that parses raw request bodies
 * @param options Configuration options for the raw body parser
 * @returns Express middleware function that preserves raw body
 */
export const createRawBodyParser = (
  options: RawBodyParserOptions = {},
): RequestHandler => {
  return express.raw({
    type: options.contentType || 'application/json',
    limit: options.limit || '2mb',
    verify: (req: RawBodyRequest, _, buf) => {
      if (buf?.length) {
        req.rawBodyBuffer = buf;
        req.rawBody = buf.toString('utf8');
      }
    },
  });
};
