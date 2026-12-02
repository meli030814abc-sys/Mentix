import handler from '../../api/categories.js';
import { runVercelHandler } from './_adapter.mjs';

export default async (request) => {
  return runVercelHandler(handler, request);
};
